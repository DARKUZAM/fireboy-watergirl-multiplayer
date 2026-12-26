/* ============================================================================
 * main.js — App bootstrap, fixed-timestep loop, Solo & Multiplayer orchestrator
 * ============================================================================ */
(function (global) {
  'use strict';

  const Levels = global.FBWG.Levels;
  const Physics = global.FBWG.Physics;
  const Renderer = global.FBWG.Renderer;
  const Network = global.FBWG.Network;
  const Input = global.FBWG.Input;
  const Audio = global.FBWG.Audio;
  const Storage = global.FBWG.Storage;
  const UI = global.FBWG.UI;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // App state
  let mode = null; // null | 'solo' | 'host' | 'client'
  let phase = 'menu'; // 'menu' | 'lobby' | 'playing' | 'paused' | 'won' | 'lost' | 'disconnected'
  let currentLevelIdx = 0;
  let currentLevelDef = Levels.get(0);
  let gameState = Physics.createState(currentLevelDef);
  let latestSnapshot = null;

  let accumulator = 0;
  let lastFrameTime = performance.now();
  let snapshotSendTimer = 0;
  let inputSendTimer = 0;
  let lastSentInputKey = '';
  let lastHudUpdate = 0;
  let netStatusDetail = '';

  const SNAPSHOT_INTERVAL = 1 / 25; // 25 Hz authoritative updates
  const INPUT_SEND_INTERVAL = 1 / 30; // 30 Hz input heartbeat while playing

  function handleEvents(events, forwardOverNet) {
    if (!events || events.length === 0) return;
    for (let i = 0; i < events.length; i++) {
      const evt = events[i];
      Renderer.emitEventFX(evt);
      switch (evt.type) {
        case 'jump': Audio.playJump(evt.role); break;
        case 'land': Audio.playLand(); break;
        case 'gem': Audio.playGem(evt.gemType); break;
        case 'plate': Audio.playPlate(evt.pressed); break;
        case 'lever': Audio.playLever(evt.on); break;
        case 'door': Audio.playDoor(evt.open); break;
        case 'exit': Audio.playExitEnter(); break;
        case 'death': Audio.playDeath(); break;
        case 'win': Audio.playWin(); break;
      }
      if (forwardOverNet && mode === 'host') {
        Network.sendEvent(evt);
      }
    }
  }

  function loadLevel(idx, broadcastToClient) {
    currentLevelIdx = Math.max(0, Math.min(Levels.count - 1, idx));
    currentLevelDef = Levels.get(currentLevelIdx);
    gameState = Physics.createState(currentLevelDef);
    latestSnapshot = null;
    accumulator = 0;
    Renderer.clearParticles();
    Input.clear();

    if (broadcastToClient && mode === 'host' && Network.isConnected()) {
      Network.sendControl('start', { levelIndex: currentLevelIdx });
      Network.sendSnapshot(Physics.serializeSnapshot(gameState));
    }
  }

  function startSoloLevel(idx) {
    Network.leaveRoom(true);
    mode = 'solo';
    loadLevel(idx, false);
    phase = 'playing';
    UI.showScreen(null);
    UI.setHudVisible(true);
    UI.setupTouchControls('solo');
    UI.updateHUD(gameState, currentLevelDef, mode, 'disconnected', null);
  }

  function startHostMatch() {
    if (mode !== 'host' || !Network.isConnected()) {
      UI.showToast('Wait for Player 2 to connect first!');
      return;
    }
    loadLevel(currentLevelIdx, true);
    phase = 'playing';
    UI.showScreen(null);
    UI.setHudVisible(true);
    UI.setupTouchControls('host');
    UI.updateHUD(gameState, currentLevelDef, mode, Network.getStatus(), Network.getRTT());
  }

  function startClientMatch(levelIndex) {
    loadLevel(levelIndex, false);
    phase = 'playing';
    UI.showScreen(null);
    UI.setHudVisible(true);
    UI.setupTouchControls('client');
    UI.updateHUD(gameState, currentLevelDef, mode, Network.getStatus(), Network.getRTT());
  }

  function refreshLobby() {
    UI.updateLobby({
      roomCode: Network.getRoomCode(),
      status: Network.getStatus(),
      isHost: mode === 'host',
      detail: netStatusDetail,
      selectedLevel: currentLevelIdx,
      onSelectLevel: (idx) => {
        currentLevelIdx = idx;
        currentLevelDef = Levels.get(idx);
        gameState = Physics.createState(currentLevelDef);
        if (Network.isConnected()) {
          Network.sendControl('level', { levelIndex: idx });
        }
        refreshLobby();
      },
    });
  }

  function handleLevelWin() {
    phase = 'won';
    const res = Storage.recordLevelComplete(currentLevelIdx, {
      time: gameState.elapsed,
      parTime: currentLevelDef.parTime,
      fireGems: gameState.fireGems,
      fireTotal: gameState.fireTotal,
      waterGems: gameState.waterGems,
      waterTotal: gameState.waterTotal,
    });
    UI.showWinModal(
      {
        stars: res.stars,
        time: gameState.elapsed,
        fireGems: gameState.fireGems,
        fireTotal: gameState.fireTotal,
        waterGems: gameState.waterGems,
        waterTotal: gameState.waterTotal,
      },
      mode === 'client',
      currentLevelIdx < Levels.count - 1
    );
  }

  function handleLevelLose() {
    phase = 'lost';
    UI.showLoseModal(gameState.lossReason, mode === 'client');
  }

  function togglePause() {
    if (phase === 'playing') {
      phase = 'paused';
      UI.showPauseModal(mode, Network.getRoomCode());
      if (mode === 'host') {
        Network.sendControl('pause');
      }
    } else if (phase === 'paused') {
      resumeGame();
    }
  }

  function resumeGame() {
    if (phase !== 'paused') return;
    phase = 'playing';
    UI.showScreen(null);
    if (mode === 'host') {
      Network.sendControl('resume');
    }
  }

  function restartLevel() {
    if (mode === 'client') {
      Network.sendControl('request_restart');
      UI.showToast('Asked host to restart level.');
      return;
    }
    loadLevel(currentLevelIdx, mode === 'host');
    phase = 'playing';
    UI.showScreen(null);
    UI.setHudVisible(true);
    if (mode === 'host') {
      Network.sendControl('restart', { levelIndex: currentLevelIdx });
    }
  }

  function leaveToMenu() {
    Network.leaveRoom(true);
    mode = null;
    phase = 'menu';
    UI.setHudVisible(false);
    UI.setupTouchControls(null);
    UI.showScreen('screenMenu');
    loadLevel(currentLevelIdx, false);
  }

  function copyRoomCode() {
    const code = Network.getRoomCode();
    if (!code) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(
        () => UI.showToast(`Copied room code: ${code}`),
        () => fallbackCopy(code, `Copied room code: ${code}`)
      );
    } else {
      fallbackCopy(code, `Copied room code: ${code}`);
    }
  }

  function copyInviteLink() {
    const code = Network.getRoomCode();
    if (!code) return;
    const base = window.location.origin + window.location.pathname;
    const url = `${base}?room=${encodeURIComponent(code)}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(
        () => UI.showToast('Invite link copied! Send it to Player 2.'),
        () => fallbackCopy(url, 'Invite link copied!')
      );
    } else {
      fallbackCopy(url, 'Invite link copied!');
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      UI.showToast(okMsg || `Copied: ${text}`);
    } catch (_) {
      UI.showToast(text);
    }
    document.body.removeChild(ta);
  }

  // Wire Network callbacks
  Network.setListeners({
    onStatus(newStatus, detail) {
      netStatusDetail = detail || '';
      if (phase === 'lobby') {
        refreshLobby();
      }
      if (newStatus === 'connected') {
        if (mode === 'host') {
          Network.sendControl('welcome', { levelIndex: currentLevelIdx });
          UI.showToast('Watergirl connected!');
          if (phase === 'disconnected') {
            phase = 'playing';
            UI.showScreen(null);
            Network.sendControl('start', { levelIndex: currentLevelIdx });
            Network.sendSnapshot(Physics.serializeSnapshot(gameState));
          }
        } else if (mode === 'client' && phase === 'disconnected') {
          UI.showToast('Reconnected to host!');
        }
      } else if (newStatus === 'disconnected' && (phase === 'playing' || phase === 'paused' || phase === 'won' || phase === 'lost')) {
        phase = 'disconnected';
        UI.showDisconnectModal(detail || 'Partner disconnected.', true);
      }
      UI.updateHUD(gameState, currentLevelDef, mode, newStatus, Network.getRTT());
    },

    onPeerReady(code, role) {
      netStatusDetail =
        role === 'host'
          ? 'Share this code with Player 2 to connect directly via WebRTC.'
          : `Connecting to host room ${code}...`;
      if (phase === 'lobby') refreshLobby();
    },

    onPeerError(msg) {
      if (phase === 'lobby' && mode === 'client') {
        UI.showScreen('screenJoin');
        UI.showJoinError(msg);
        Network.leaveRoom(true);
        mode = null;
        phase = 'menu';
      } else if (phase === 'lobby' && mode === 'host') {
        netStatusDetail = msg;
        refreshLobby();
        UI.showToast(msg, 3500);
      } else {
        UI.showToast(msg, 3500);
      }
    },

    onReconnectState(info) {
      if (phase === 'playing' || phase === 'disconnected') {
        if (info.reconnecting || info.failed) {
          phase = 'disconnected';
          UI.showDisconnectModal(
            info.reason || (info.failed ? 'Could not reconnect to partner.' : 'Reconnecting...'),
            Boolean(info.failed || mode === 'host')
          );
        }
      }
    },

    onPing(rtt) {
      if (phase === 'playing') {
        UI.updateHUD(gameState, currentLevelDef, mode, Network.getStatus(), rtt);
      }
    },

    onMessage(msg) {
      if (mode === 'host') {
        if (msg.type === 'hello') {
          Network.sendControl('welcome', { levelIndex: currentLevelIdx });
          if (phase === 'playing' || phase === 'won' || phase === 'lost') {
            Network.sendControl('start', { levelIndex: currentLevelIdx });
            Network.sendSnapshot(Physics.serializeSnapshot(gameState));
          }
        } else if (msg.type === 'request_restart') {
          UI.showToast('Partner requested a level restart.');
          restartLevel();
        }
        return;
      }

      if (mode === 'client') {
        switch (msg.type) {
          case 'welcome':
            if (typeof msg.levelIndex === 'number') {
              currentLevelIdx = Math.max(0, Math.min(Levels.count - 1, msg.levelIndex));
              currentLevelDef = Levels.get(currentLevelIdx);
              if (phase === 'lobby') refreshLobby();
            }
            break;
          case 'level':
            if (typeof msg.levelIndex === 'number') {
              currentLevelIdx = Math.max(0, Math.min(Levels.count - 1, msg.levelIndex));
              currentLevelDef = Levels.get(currentLevelIdx);
              if (phase === 'lobby') refreshLobby();
            }
            break;
          case 'start':
          case 'restart':
            startClientMatch(typeof msg.levelIndex === 'number' ? msg.levelIndex : currentLevelIdx);
            break;
          case 'snapshot':
            if (msg.data && typeof msg.data === 'object') {
              latestSnapshot = msg.data;
              // Sync win/loss transitions smoothly once host declares them
              if (phase === 'playing' && msg.data.st === 'won') {
                Physics.applySnapshot(gameState, msg.data, false, 1);
                handleLevelWin();
              } else if (phase === 'playing' && msg.data.st === 'lost') {
                Physics.applySnapshot(gameState, msg.data, false, 1);
                handleLevelLose();
              }
            }
            break;
          case 'event':
            handleEvents([msg.data], false);
            break;
          case 'pause':
            if (phase === 'playing') {
              phase = 'paused';
              UI.showPauseModal(mode, Network.getRoomCode());
            }
            break;
          case 'resume':
            if (phase === 'paused') {
              phase = 'playing';
              UI.showScreen(null);
            }
            break;
        }
      }
    },
  });

  // Expose minimal API for level select cards
  global.FBWG.App = {
    selectLevelFromUI(idx) {
      if (mode === 'host') {
        currentLevelIdx = idx;
        if (Network.isConnected()) {
          loadLevel(idx, true);
          phase = 'playing';
          UI.showScreen(null);
          UI.setHudVisible(true);
        } else {
          phase = 'lobby';
          UI.showScreen('screenLobby');
          refreshLobby();
        }
      } else {
        startSoloLevel(idx);
      }
    },
  };

  // Global hotkeys (Esc to pause/resume, R to restart, Space/Enter on Win/Loss!)
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.code === 'Escape') {
      if (phase === 'playing' || phase === 'paused') {
        e.preventDefault();
        togglePause();
      }
    } else if (e.code === 'KeyR' && (phase === 'playing' || phase === 'lost')) {
      e.preventDefault();
      restartLevel();
    } else if ((e.code === 'Space' || e.code === 'Enter') && phase === 'lost' && mode !== 'client') {
      e.preventDefault();
      restartLevel();
    } else if ((e.code === 'Space' || e.code === 'Enter') && phase === 'won' && mode !== 'client') {
      e.preventDefault();
      if (currentLevelIdx < Levels.count - 1) {
        loadLevel(currentLevelIdx + 1, mode === 'host');
        phase = 'playing';
        UI.showScreen(null);
      } else {
        leaveToMenu();
      }
    }
  });

  // Bind UI buttons
  Input.init();
  UI.bindStaticHandlers({
    onPlaySolo() {
      startSoloLevel(Storage.load().lastLevel || 0);
    },
    onCreateRoom() {
      mode = 'host';
      phase = 'lobby';
      netStatusDetail = 'Initializing PeerJS signaling...';
      UI.showScreen('screenLobby');
      UI.setHudVisible(false);
      refreshLobby();
      const code = Network.hostRoom();
      if (!code) {
        mode = null;
        phase = 'menu';
        UI.showScreen('screenMenu');
      }
    },
    onJoinRoom(rawCode) {
      const clean = Network.sanitizeRoomCode(rawCode);
      if (clean.length !== 6) {
        UI.showJoinError('Please enter a valid 6-character room code.');
        return;
      }
      UI.showJoinError('');
      mode = 'client';
      phase = 'lobby';
      netStatusDetail = `Connecting to room ${clean}...`;
      const ok = Network.joinRoom(clean);
      if (!ok) {
        mode = null;
        phase = 'menu';
        return;
      }
      UI.showScreen('screenLobby');
      refreshLobby();
    },
    onCopyCode: copyRoomCode,
    onCopyLink: copyInviteLink,
    onLeaveRoom: leaveToMenu,
    onLobbyStart: startHostMatch,
    onRestart: restartLevel,
    onTogglePause: togglePause,
    onResume: resumeGame,
    onLeaveToMenu: leaveToMenu,
    onNextLevel() {
      if (currentLevelIdx < Levels.count - 1) {
        loadLevel(currentLevelIdx + 1, mode === 'host');
        phase = 'playing';
        UI.showScreen(null);
      } else {
        leaveToMenu();
      }
    },
    onReconnect() {
      Network.manualReconnect();
      UI.showToast('Attempting to reconnect...');
    },
  });

  // Main animation & fixed-timestep physics loop
  function frame(now) {
    const rawDt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    // Update simulation
    if (phase === 'playing') {
      if (mode === 'solo' || mode === 'host') {
        accumulator += rawDt;
        while (accumulator >= Physics.FIXED_DT) {
          accumulator -= Physics.FIXED_DT;
          const localInp = Input.getLocalInputs(mode);
          const inputs =
            mode === 'solo'
              ? localInp
              : {
                  fire: localInp.fire, // Host controls Fireboy ONLY
                  water: Network.getRemoteInput(), // Strictly validated client inputs
                };
          const events = Physics.step(gameState, currentLevelDef, inputs, Physics.FIXED_DT);
          handleEvents(events, mode === 'host');

          if (gameState.status === 'won') {
            handleLevelWin();
            if (mode === 'host') {
              Network.sendSnapshot(Physics.serializeSnapshot(gameState));
            }
            break;
          }
          if (gameState.status === 'lost') {
            handleLevelLose();
            if (mode === 'host') {
              Network.sendSnapshot(Physics.serializeSnapshot(gameState));
            }
            break;
          }
        }

        // Authoritative snapshot broadcast (Host -> Client)
        if (mode === 'host' && Network.isConnected()) {
          snapshotSendTimer += rawDt;
          if (snapshotSendTimer >= SNAPSHOT_INTERVAL) {
            snapshotSendTimer = 0;
            Network.sendSnapshot(Physics.serializeSnapshot(gameState));
          }
        }
      } else if (mode === 'client') {
        // Client sends ONLY its sanitized Watergirl input flags to Host
        const localInp = Input.getLocalInputs('client').water;
        const inpKey = `${localInp.left ? 1 : 0}${localInp.right ? 1 : 0}${localInp.jump ? 1 : 0}`;
        inputSendTimer += rawDt;
        if (inpKey !== lastSentInputKey || inputSendTimer >= INPUT_SEND_INTERVAL) {
          lastSentInputKey = inpKey;
          inputSendTimer = 0;
          Network.sendInput(localInp);
        }

        // Smoothly interpolate authoritative snapshot from host
        if (latestSnapshot) {
          const useInterp = Storage.getSettings().interpolation;
          const alpha = Math.min(1, rawDt * 18);
          Physics.applySnapshot(gameState, latestSnapshot, useInterp, alpha);
        }
      }
    }

    // Visual effects & background animation always run smoothly (even behind Main Menu!)
    Renderer.updateEffects(rawDt, currentLevelDef);
    if (phase === 'playing') {
      Renderer.emitTrailForState(gameState, currentLevelDef);
    }

    // Draw scene
    const labels =
      mode === 'host' || mode === 'client'
        ? { fire: mode === 'host' ? 'YOU' : 'P1', water: mode === 'client' ? 'YOU' : 'P2' }
        : null;
    Renderer.render(ctx, currentLevelDef, gameState, { labels });

    // Throttled HUD refresh (~10 Hz)
    if (phase === 'playing' && now - lastHudUpdate > 95) {
      lastHudUpdate = now;
      UI.updateHUD(gameState, currentLevelDef, mode, Network.getStatus(), Network.getRTT());
    }

    requestAnimationFrame(frame);
  }

  // Kick off on Main Menu with live animated Forest Temple behind it!
  loadLevel(0, false);
  UI.showScreen('screenMenu');

  // Auto-fill and join if opened via shareable invite link (?room=XXXXXX)
  try {
    const params = new URLSearchParams(window.location.search);
    const inviteCode = Network.sanitizeRoomCode(params.get('room') || '');
    if (inviteCode.length === 6) {
      const inputEl = document.getElementById('inputRoomCode');
      if (inputEl) inputEl.value = inviteCode;
      UI.showToast(`Joining invited room ${inviteCode}...`, 3000);
      mode = 'client';
      phase = 'lobby';
      netStatusDetail = `Connecting to invited room ${inviteCode}...`;
      const ok = Network.joinRoom(inviteCode);
      if (ok) {
        UI.showScreen('screenLobby');
        refreshLobby();
      } else {
        mode = null;
        phase = 'menu';
      }
    }
  } catch (_) {
    // Ignore malformed query string
  }

  requestAnimationFrame(frame);
})(window);
