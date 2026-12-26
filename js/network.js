/* ============================================================================
 * network.js — WebRTC Peer-to-Peer Multiplayer via PeerJS (NO dedicated server)
 *
 * Security & Authority:
 *  - Host runs the authoritative simulation (Fireboy + Watergirl + world).
 *  - Client ONLY sends sanitized input flags: { left, right, jump, seq }.
 *  - Host NEVER accepts remote positions, velocities, gems, switches, or wins.
 *  - Signaling uses public PeerJS server (0.peerjs.com) + STUN, with optional
 *    user-configured TURN fallback from Settings.
 * ============================================================================ */
(function (global) {
  'use strict';

  const PEER_PREFIX = 'fbwg-mp-';
  // Unambiguous alphabet (no 0/O/1/I)
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const HEARTBEAT_INTERVAL = 2000;
  const HEARTBEAT_TIMEOUT = 7500;
  const MAX_RECONNECT_ATTEMPTS = 5;

  let peer = null;
  let conn = null;
  let role = null; // 'host' | 'client' | null
  let roomCode = '';
  let status = 'disconnected'; // 'disconnected' | 'connecting' | 'connected'
  let intentionalLeave = false;
  let lastHeartbeatRecv = 0;
  let heartbeatTimer = null;
  let reconnectTimer = null;
  let reconnectAttempts = 0;
  let remoteInputSeq = -1;
  let localInputSeq = 0;
  let rttMs = null;

  // Strictly validated remote input cache (host side only)
  const remoteInput = { left: false, right: false, jump: false };

  // Callbacks set by main.js
  const listeners = {
    onStatus: null,
    onMessage: null,
    onPeerReady: null,
    onPeerError: null,
    onReconnectState: null,
    onPing: null,
  };

  function generateRoomCode() {
    let code = '';
    if (global.crypto && global.crypto.getRandomValues) {
      const buf = new Uint8Array(6);
      global.crypto.getRandomValues(buf);
      for (let i = 0; i < 6; i++) {
        code += CODE_ALPHABET[buf[i] % CODE_ALPHABET.length];
      }
    } else {
      for (let i = 0; i < 6; i++) {
        code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
    }
    return code;
  }

  function sanitizeRoomCode(raw) {
    return String(raw || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
  }

  function setStatus(newStatus, detail) {
    status = newStatus;
    if (typeof listeners.onStatus === 'function') {
      listeners.onStatus(newStatus, detail || '');
    }
  }

  function clearTimers() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function resetRemoteInput() {
    remoteInput.left = false;
    remoteInput.right = false;
    remoteInput.jump = false;
    remoteInputSeq = -1;
  }

  function isPeerJSAvailable() {
    return typeof global.Peer === 'function';
  }

  function createPeerInstance(peerId) {
    const iceServers = global.FBWG.Storage.getIceServers();
    const opts = {
      host: '0.peerjs.com',
      port: 443,
      path: '/',
      secure: true,
      debug: 0,
      config: { iceServers },
    };
    return peerId ? new global.Peer(peerId, opts) : new global.Peer(opts);
  }

  function startHeartbeat() {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    lastHeartbeatRecv = Date.now();
    heartbeatTimer = setInterval(() => {
      if (!conn || !conn.open) return;
      const now = Date.now();
      if (now - lastHeartbeatRecv > HEARTBEAT_TIMEOUT) {
        handleConnectionDrop('Connection timed out.');
        return;
      }
      sendRaw({ type: 'ping', t: now });
    }, HEARTBEAT_INTERVAL);
  }

  function sendRaw(obj) {
    if (!conn || !conn.open) return false;
    try {
      conn.send(obj);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Strictly validate incoming packets to never trust remote data blindly
  function handleIncomingData(data) {
    if (!data || typeof data !== 'object' || typeof data.type !== 'string') return;

    lastHeartbeatRecv = Date.now();

    if (data.type === 'ping') {
      sendRaw({ type: 'pong', t: Number(data.t) || 0 });
      return;
    }
    if (data.type === 'pong') {
      const sent = Number(data.t) || 0;
      if (sent > 0) {
        rttMs = Math.max(0, Math.min(9999, Date.now() - sent));
        if (typeof listeners.onPing === 'function') listeners.onPing(rttMs);
      }
      return;
    }

    if (role === 'host') {
      // Host ONLY accepts input flags, ready/hello, or safe control requests from client!
      if (data.type === 'input') {
        const seq = Number(data.seq);
        if (!Number.isFinite(seq) || seq < remoteInputSeq) return;
        remoteInputSeq = seq;
        remoteInput.left = Boolean(data.left);
        remoteInput.right = Boolean(data.right);
        remoteInput.jump = Boolean(data.jump);
        return;
      }
      if (data.type === 'hello') {
        if (typeof listeners.onMessage === 'function') {
          listeners.onMessage({ type: 'hello', version: String(data.version || '').slice(0, 10) });
        }
        return;
      }
      if (data.type === 'request_restart') {
        if (typeof listeners.onMessage === 'function') {
          listeners.onMessage({ type: 'request_restart' });
        }
        return;
      }
      if (data.type === 'leave') {
        handleConnectionDrop('Partner left the room.');
        return;
      }
      // Everything else (e.g. forged snapshots, positions, wins) is DROPPED silently!
      return;
    }

    if (role === 'client') {
      const allowed = ['welcome', 'start', 'snapshot', 'event', 'pause', 'resume', 'restart', 'level', 'leave'];
      if (!allowed.includes(data.type)) return;
      if (data.type === 'leave') {
        handleConnectionDrop('Host closed the room.');
        return;
      }
      if (typeof listeners.onMessage === 'function') {
        listeners.onMessage(data);
      }
    }
  }

  function wireConnection(dataConn) {
    // Reject extra simultaneous connections on host if already connected
    if (conn && conn !== dataConn && conn.open) {
      try { dataConn.close(); } catch (_) {}
      return;
    }

    conn = dataConn;
    conn.on('open', () => {
      reconnectAttempts = 0;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      resetRemoteInput();
      setStatus('connected', role === 'host' ? 'Watergirl joined!' : 'Connected to host!');
      startHeartbeat();
      if (typeof listeners.onReconnectState === 'function') {
        listeners.onReconnectState({ reconnecting: false, attempt: 0, max: MAX_RECONNECT_ATTEMPTS });
      }
      if (role === 'client') {
        sendRaw({ type: 'hello', version: '1.0' });
      }
    });

    conn.on('data', handleIncomingData);

    conn.on('close', () => {
      if (conn === dataConn) {
        conn = null;
        if (!intentionalLeave) {
          handleConnectionDrop('Peer disconnected.');
        }
      }
    });

    conn.on('error', () => {
      if (!intentionalLeave) {
        handleConnectionDrop('WebRTC connection error.');
      }
    });
  }

  function handleConnectionDrop(reason) {
    clearTimers();
    resetRemoteInput();
    rttMs = null;
    if (conn) {
      try { conn.close(); } catch (_) {}
      conn = null;
    }
    if (intentionalLeave) {
      setStatus('disconnected', '');
      return;
    }
    setStatus('disconnected', reason || 'Connection lost.');

    // Client automatically tries to reconnect to host with backoff
    if (role === 'client' && roomCode && peer && !peer.destroyed) {
      scheduleClientReconnect();
    } else if (role === 'host') {
      // Host stays alive on signaling server so client can reconnect seamlessly!
      if (typeof listeners.onReconnectState === 'function') {
        listeners.onReconnectState({ reconnecting: true, attempt: 0, max: MAX_RECONNECT_ATTEMPTS, reason: 'Waiting for partner to reconnect...' });
      }
    }
  }

  function scheduleClientReconnect() {
    if (intentionalLeave || reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      if (typeof listeners.onReconnectState === 'function') {
        listeners.onReconnectState({
          reconnecting: false,
          failed: true,
          attempt: reconnectAttempts,
          max: MAX_RECONNECT_ATTEMPTS,
          reason: 'Unable to reconnect to host.',
        });
      }
      return;
    }

    reconnectAttempts++;
    const delay = Math.min(4000, 900 * reconnectAttempts);
    setStatus('connecting', `Reconnecting (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})...`);
    if (typeof listeners.onReconnectState === 'function') {
      listeners.onReconnectState({
        reconnecting: true,
        attempt: reconnectAttempts,
        max: MAX_RECONNECT_ATTEMPTS,
        reason: `Reconnecting (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})...`,
      });
    }

    reconnectTimer = setTimeout(() => {
      if (intentionalLeave || !peer || peer.destroyed) return;
      try {
        if (peer.disconnected) peer.reconnect();
        const nextConn = peer.connect(PEER_PREFIX + roomCode, { reliable: true });
        wireConnection(nextConn);
      } catch (_) {
        scheduleClientReconnect();
      }
    }, delay);
  }

  function hostRoom(codeOverride) {
    leaveRoom(true);
    if (!isPeerJSAvailable()) {
      const msg = 'PeerJS library could not be loaded. Check your internet connection to play online.';
      setStatus('disconnected', msg);
      if (typeof listeners.onPeerError === 'function') listeners.onPeerError(msg);
      return null;
    }

    intentionalLeave = false;
    role = 'host';
    roomCode = codeOverride ? sanitizeRoomCode(codeOverride) : generateRoomCode();
    setStatus('connecting', 'Creating room...');

    try {
      peer = createPeerInstance(PEER_PREFIX + roomCode);
    } catch (err) {
      const msg = 'Could not start WebRTC peer: ' + (err && err.message ? err.message : 'Unknown error');
      setStatus('disconnected', msg);
      if (typeof listeners.onPeerError === 'function') listeners.onPeerError(msg);
      return null;
    }

    peer.on('open', () => {
      setStatus('connecting', 'Waiting for Player 2...');
      if (typeof listeners.onPeerReady === 'function') {
        listeners.onPeerReady(roomCode, 'host');
      }
    });

    peer.on('connection', (incoming) => {
      wireConnection(incoming);
    });

    peer.on('disconnected', () => {
      if (!intentionalLeave && peer && !peer.destroyed) {
        try { peer.reconnect(); } catch (_) {}
      }
    });

    peer.on('error', (err) => {
      const t = err && err.type ? err.type : '';
      if (t === 'unavailable-id' && !codeOverride) {
        // Rare 6-char collision — retry automatically with a fresh code
        hostRoom(generateRoomCode());
        return;
      }
      const msg =
        t === 'network' || t === 'server-error'
          ? 'Signaling server unreachable. Check your internet connection.'
          : (err && err.message) || 'PeerJS error.';
      setStatus('disconnected', msg);
      if (typeof listeners.onPeerError === 'function') listeners.onPeerError(msg);
    });

    return roomCode;
  }

  function joinRoom(rawCode) {
    const code = sanitizeRoomCode(rawCode);
    if (code.length !== 6) {
      const msg = 'Please enter a valid 6-character room code.';
      if (typeof listeners.onPeerError === 'function') listeners.onPeerError(msg);
      return false;
    }
    leaveRoom(true);
    if (!isPeerJSAvailable()) {
      const msg = 'PeerJS library could not be loaded. Check your internet connection to play online.';
      setStatus('disconnected', msg);
      if (typeof listeners.onPeerError === 'function') listeners.onPeerError(msg);
      return false;
    }

    intentionalLeave = false;
    role = 'client';
    roomCode = code;
    reconnectAttempts = 0;
    setStatus('connecting', `Joining room ${code}...`);

    try {
      peer = createPeerInstance(null);
    } catch (err) {
      const msg = 'Could not start WebRTC peer: ' + (err && err.message ? err.message : 'Unknown error');
      setStatus('disconnected', msg);
      if (typeof listeners.onPeerError === 'function') listeners.onPeerError(msg);
      return false;
    }

    peer.on('open', () => {
      if (typeof listeners.onPeerReady === 'function') {
        listeners.onPeerReady(roomCode, 'client');
      }
      try {
        const outConn = peer.connect(PEER_PREFIX + roomCode, { reliable: true });
        wireConnection(outConn);
      } catch (_) {
        scheduleClientReconnect();
      }
    });

    peer.on('disconnected', () => {
      if (!intentionalLeave && peer && !peer.destroyed) {
        try { peer.reconnect(); } catch (_) {}
      }
    });

    peer.on('error', (err) => {
      const t = err && err.type ? err.type : '';
      const msg =
        t === 'peer-unavailable'
          ? `Room "${code}" not found. Verify the code and ensure host is waiting.`
          : t === 'network' || t === 'server-error'
            ? 'Signaling server unreachable. Check your internet connection.'
            : (err && err.message) || 'Could not join room.';
      setStatus('disconnected', msg);
      if (typeof listeners.onPeerError === 'function') listeners.onPeerError(msg);
    });

    return true;
  }

  function manualReconnect() {
    if (!role || !roomCode) return;
    if (role === 'client') {
      reconnectAttempts = 0;
      if (!peer || peer.destroyed) {
        joinRoom(roomCode);
      } else {
        scheduleClientReconnect();
      }
    } else if (role === 'host') {
      if (peer && !peer.destroyed && peer.disconnected) {
        try { peer.reconnect(); } catch (_) {}
      }
      setStatus('connecting', 'Waiting for Player 2...');
    }
  }

  function leaveRoom(silent) {
    intentionalLeave = true;
    clearTimers();
    if (conn && conn.open) {
      try { conn.send({ type: 'leave' }); } catch (_) {}
    }
    if (conn) {
      try { conn.close(); } catch (_) {}
      conn = null;
    }
    if (peer) {
      try { peer.destroy(); } catch (_) {}
      peer = null;
    }
    resetRemoteInput();
    role = null;
    roomCode = '';
    rttMs = null;
    reconnectAttempts = 0;
    if (!silent) {
      setStatus('disconnected', '');
    } else {
      status = 'disconnected';
    }
  }

  function sendInput(inp) {
    if (role !== 'client' || !conn || !conn.open) return;
    localInputSeq++;
    sendRaw({
      type: 'input',
      seq: localInputSeq,
      left: Boolean(inp && inp.left),
      right: Boolean(inp && inp.right),
      jump: Boolean(inp && inp.jump),
    });
  }

  function sendSnapshot(snapshot) {
    if (role !== 'host' || !conn || !conn.open) return;
    sendRaw({ type: 'snapshot', data: snapshot });
  }

  function sendEvent(evt) {
    if (role !== 'host' || !conn || !conn.open) return;
    sendRaw({ type: 'event', data: evt });
  }

  function sendControl(type, payload) {
    if (!conn || !conn.open) return;
    sendRaw(Object.assign({ type }, payload || {}));
  }

  global.FBWG = global.FBWG || {};
  global.FBWG.Network = {
    setListeners(map) {
      Object.assign(listeners, map);
    },
    isPeerJSAvailable,
    hostRoom,
    joinRoom,
    manualReconnect,
    leaveRoom,
    sendInput,
    sendSnapshot,
    sendEvent,
    sendControl,
    getRemoteInput() {
      return remoteInput;
    },
    getRole() {
      return role;
    },
    getRoomCode() {
      return roomCode;
    },
    getStatus() {
      return status;
    },
    isConnected() {
      return status === 'connected' && Boolean(conn && conn.open);
    },
    getRTT() {
      return rttMs;
    },
    sanitizeRoomCode,
  };
})(window);
