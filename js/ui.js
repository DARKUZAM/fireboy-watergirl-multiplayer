/* ============================================================================
 * ui.js — Menu navigation, Lobby, Level Select, Settings, HUD & Toasts
 * ============================================================================ */
(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const SCREENS = [
    'screenMenu',
    'screenJoin',
    'screenLobby',
    'screenLevels',
    'screenSettings',
    'screenHelp',
    'screenPause',
    'screenWin',
    'screenLose',
    'screenDisconnect',
  ];

  let toastTimer = null;
  let settingsReturnScreen = 'screenMenu';
  let levelsReturnScreen = 'screenMenu';
  let activeKeyBtn = null;

  function showToast(msg, durationMs) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, durationMs || 2400);
  }

  function showScreen(screenId) {
    const root = $('overlayRoot');
    SCREENS.forEach((id) => {
      const node = $(id);
      if (node) node.classList.toggle('hidden', id !== screenId);
    });
    if (screenId) {
      root.classList.remove('hidden');
    } else {
      root.classList.add('hidden');
    }
    if (screenId === 'screenMenu') {
      updateMenuStars();
    } else if (screenId === 'screenLevels') {
      renderLevelGrid();
    } else if (screenId === 'screenSettings') {
      populateSettings();
    } else if (screenId === 'screenHelp') {
      populateHelpControls();
    }
  }

  function setHudVisible(visible) {
    $('hud').classList.toggle('hidden', !visible);
    if ($('controlsHintBar')) {
      $('controlsHintBar').classList.toggle('hidden', !visible);
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function updateHUD(state, levelDef, mode, netStatus, pingMs) {
    if (!state || !levelDef) return;
    $('hudLevelNum').textContent = String(levelDef.id + 1);
    $('hudLevelName').textContent = levelDef.name;
    $('hudFireGems').textContent = `${state.fireGems}/${state.fireTotal}`;
    $('hudWaterGems').textContent = `${state.waterGems}/${state.waterTotal}`;
    $('hudTimer').textContent = formatTime(state.elapsed);

    const netBadge = $('hudNetBadge');
    const roleTag = $('hudRoleTag');
    if (mode === 'host' || mode === 'client') {
      netBadge.classList.remove('hidden');
      roleTag.classList.remove('hidden');
      const dot = $('hudStatusDot');
      dot.className = 'status-dot ' + netStatus;
      $('hudStatusText').textContent =
        netStatus === 'connected'
          ? 'Connected'
          : netStatus === 'connecting'
            ? 'Connecting'
            : 'Disconnected';
      $('hudPing').textContent = pingMs !== null && netStatus === 'connected' ? `${pingMs}ms` : '';

      roleTag.className = 'hud-pill role-tag ' + (mode === 'host' ? 'fire' : 'water');
      roleTag.textContent = mode === 'host' ? 'You: Fireboy' : 'You: Watergirl';
      if ($('controlsHintBar')) {
        $('controlsHintBar').innerHTML =
          '<strong>Move:</strong> A/D or ←/→ &nbsp;•&nbsp; <strong>Jump:</strong> W / ↑ / <strong>Space</strong> &nbsp;•&nbsp; <strong>R:</strong> Restart';
      }
    } else {
      netBadge.classList.add('hidden');
      roleTag.classList.add('hidden');
      if ($('controlsHintBar')) {
        $('controlsHintBar').innerHTML =
          '<strong class="fire-text">Fireboy:</strong> A/D + W &nbsp;•&nbsp; <strong class="water-text">Watergirl:</strong> ←/→ + ↑ / <strong>Space</strong> &nbsp;•&nbsp; <strong>R:</strong> Restart';
      }
    }
  }

  function updateMenuStars() {
    const total = global.FBWG.Storage.getTotalStars();
    const max = global.FBWG.Levels.count * 3;
    $('menuStars').textContent = `★ ${total} / ${max} Stars`;
  }

  function renderLevelGrid(onPick) {
    const grid = $('levelGrid');
    grid.innerHTML = '';
    const Levels = global.FBWG.Levels;
    const Storage = global.FBWG.Storage;

    Levels.list.forEach((lvl, idx) => {
      const rec = Storage.getLevelRecord(idx);
      const stars = rec ? rec.stars : 0;
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      const fTotal = lvl.gems.filter((g) => g.type === 'fire').length;
      const wTotal = lvl.gems.filter((g) => g.type === 'water').length;

      const card = document.createElement('button');
      card.className = 'level-card';
      card.innerHTML = `
        <div class="theme-stripe theme-${lvl.theme}"></div>
        <div class="level-card-top">
          <span class="level-card-num">TEMPLE ${idx + 1}</span>
          <span class="level-stars">${starStr}</span>
        </div>
        <div class="level-card-name">${lvl.name}</div>
        <div class="level-card-sub">${lvl.subtitle}</div>
        <div class="level-card-meta">
          <span>${rec && rec.completed ? 'Best: ' + formatTime(rec.bestTime) : 'Par: ' + formatTime(lvl.parTime)}</span>
          <span>🔥 ${rec ? rec.fireGems : 0}/${fTotal} &nbsp; 💧 ${rec ? rec.waterGems : 0}/${wTotal}</span>
        </div>
      `;
      card.addEventListener('click', () => {
        global.FBWG.Audio.playClick();
        if (typeof onPick === 'function') {
          onPick(idx);
        } else if (global.FBWG.App && global.FBWG.App.selectLevelFromUI) {
          global.FBWG.App.selectLevelFromUI(idx);
        }
      });
      grid.appendChild(card);
    });
  }

  function renderLobbyLevelChips(selectedIndex, isHost, onSelect) {
    const wrap = $('lobbyLevelPicker');
    wrap.innerHTML = '';
    global.FBWG.Levels.list.forEach((lvl, idx) => {
      const btn = document.createElement('button');
      btn.className = 'lvl-chip' + (idx === selectedIndex ? ' active' : '');
      btn.textContent = `${idx + 1}. ${lvl.name}`;
      btn.disabled = !isHost;
      btn.addEventListener('click', () => {
        if (!isHost) return;
        global.FBWG.Audio.playClick();
        onSelect(idx);
      });
      wrap.appendChild(btn);
    });
  }

  function updateLobby(info) {
    $('lobbyRoomCode').textContent = info.roomCode || '------';
    const pillDot = $('lobbyStatusDot');
    const pillText = $('lobbyStatusText');
    pillDot.className = 'status-dot ' + info.status;
    pillText.textContent =
      info.status === 'connected'
        ? 'Connected'
        : info.status === 'connecting'
          ? 'Connecting'
          : 'Disconnected';

    const waterSlot = $('slotWater');
    const waterStatus = $('slotWaterStatus');
    const startBtn = $('btnLobbyStart');

    if (info.isHost) {
      $('lobbyTitle').textContent = 'Host Multiplayer Lobby';
      $('slotFireStatus').textContent = 'You (Ready)';
      if (info.status === 'connected') {
        waterSlot.classList.add('ready');
        waterStatus.textContent = 'Partner Connected (Ready)';
        startBtn.disabled = false;
        startBtn.textContent = 'Start Game';
      } else {
        waterSlot.classList.remove('ready');
        waterStatus.textContent = info.detail || 'Waiting for player...';
        startBtn.disabled = true;
        startBtn.textContent = 'Waiting for Partner...';
      }
      startBtn.classList.remove('hidden');
    } else {
      $('lobbyTitle').textContent = 'Joined Multiplayer Lobby';
      $('slotFireStatus').textContent = info.status === 'connected' ? 'Host Connected' : 'Connecting...';
      waterSlot.classList.toggle('ready', info.status === 'connected');
      waterStatus.textContent = 'You (Watergirl)';
      startBtn.classList.add('hidden');
    }

    if (info.detail) {
      $('lobbyMessage').textContent = info.detail;
    }

    renderLobbyLevelChips(info.selectedLevel, info.isHost, info.onSelectLevel);
  }

  function populateSettings() {
    const s = global.FBWG.Storage.getSettings();
    const c = global.FBWG.Storage.getControls();
    $('optVolume').value = String(s.volume);
    $('optSfx').checked = s.sfxEnabled;
    $('optAmbience').checked = s.ambienceEnabled;
    $('optInterp').checked = s.interpolation;
    $('optShake').checked = s.screenShake;
    $('optTurnUrl').value = s.turnUrl || '';
    $('optTurnUser').value = s.turnUser || '';
    $('optTurnCred').value = s.turnCredential || '';

    document.querySelectorAll('.key-btn').forEach((btn) => {
      const role = btn.dataset.role;
      const action = btn.dataset.action;
      btn.classList.remove('listening');
      btn.textContent = global.FBWG.Storage.formatKeyCode(c[role][action]);
    });
  }

  function populateHelpControls() {
    const c = global.FBWG.Storage.getControls();
    const fmt = global.FBWG.Storage.formatKeyCode;
    $('helpControlsList').innerHTML = `
      <li><strong>Multiplayer (Both Players):</strong> Move with <strong>A/D</strong> or <strong>←/→</strong>, Jump with <strong>W</strong>, <strong>↑</strong>, or <strong>Space</strong>!</li>
      <li><strong class="fire-text">Solo Fireboy:</strong> ${fmt(c.fire.left)} / ${fmt(c.fire.right)} move, ${fmt(c.fire.jump)} / L-Shift jump.</li>
      <li><strong class="water-text">Solo Watergirl:</strong> ${fmt(c.water.left)} / ${fmt(c.water.right)} move, ${fmt(c.water.jump)} / <strong>Space</strong> jump.</li>
      <li><strong>Pause:</strong> Esc &nbsp; &bull; &nbsp; <strong>Restart / Retry:</strong> R or Space</li>
    `;
  }

  function showJoinError(msg) {
    const el = $('joinError');
    if (!msg) {
      el.classList.add('hidden');
      el.textContent = '';
    } else {
      el.textContent = msg;
      el.classList.remove('hidden');
    }
  }

  function showWinModal(stats, isClient, hasNext) {
    const stars = stats.stars || 1;
    $('winStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    $('winTime').textContent = formatTime(stats.time);
    $('winFire').textContent = `${stats.fireGems}/${stats.fireTotal}`;
    $('winWater').textContent = `${stats.waterGems}/${stats.waterTotal}`;
    $('btnWinNext').classList.toggle('hidden', !hasNext || isClient);
    $('btnWinReplay').classList.toggle('hidden', isClient);
    $('winGuestHint').classList.toggle('hidden', !isClient);
    showScreen('screenWin');
  }

  function showLoseModal(reason, isClient) {
    $('loseReason').textContent = reason || 'A hero touched a hazard!';
    $('btnLoseRetry').disabled = Boolean(isClient);
    $('btnLoseRetry').textContent = isClient ? 'Waiting for Host...' : 'Try Again';
    showScreen('screenLose');
  }

  function showPauseModal(mode, roomCode) {
    const isMulti = mode === 'host' || mode === 'client';
    $('pauseRoomTag').textContent = isMulti && roomCode ? `ROOM: ${roomCode}` : 'SOLO';
    $('btnPauseCopyCode').classList.toggle('hidden', !isMulti);
    $('btnPauseRestart').textContent = mode === 'client' ? 'Request Restart' : 'Restart Level';
    $('btnPauseLevels').classList.toggle('hidden', mode === 'client');
    $('btnPauseLeave').textContent = isMulti ? 'Leave Room' : 'Main Menu';
    showScreen('screenPause');
  }

  function showDisconnectModal(message, showReconnect) {
    $('disconnectText').textContent = message || 'Connection to partner was interrupted.';
    $('btnReconnectNow').classList.toggle('hidden', !showReconnect);
    showScreen('screenDisconnect');
  }

  function setupTouchControls(mode) {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const container = $('touchControls');
    if (!isTouch || !mode) {
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');
    $('touchFire').classList.toggle('hidden', mode === 'client');
    $('touchWater').classList.toggle('hidden', mode === 'host');
  }

  function bindStaticHandlers(handlers) {
    // Menu navigation
    $('btnPlaySolo').addEventListener('click', () => {
      global.FBWG.Audio.unlock();
      global.FBWG.Audio.playClick();
      handlers.onPlaySolo();
    });
    $('btnCreateRoom').addEventListener('click', () => {
      global.FBWG.Audio.unlock();
      global.FBWG.Audio.playClick();
      handlers.onCreateRoom();
    });
    $('btnJoinRoomOpen').addEventListener('click', () => {
      global.FBWG.Audio.unlock();
      global.FBWG.Audio.playClick();
      showJoinError('');
      showScreen('screenJoin');
      setTimeout(() => $('inputRoomCode').focus(), 80);
    });
    $('btnLevelSelect').addEventListener('click', () => {
      global.FBWG.Audio.unlock();
      global.FBWG.Audio.playClick();
      levelsReturnScreen = 'screenMenu';
      showScreen('screenLevels');
    });
    $('btnSettings').addEventListener('click', () => {
      global.FBWG.Audio.unlock();
      global.FBWG.Audio.playClick();
      settingsReturnScreen = 'screenMenu';
      showScreen('screenSettings');
    });
    $('btnHowToPlay').addEventListener('click', () => {
      global.FBWG.Audio.unlock();
      global.FBWG.Audio.playClick();
      showScreen('screenHelp');
    });

    // Generic close buttons
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.FBWG.Audio.playClick();
        const target = btn.dataset.close;
        if (target === 'screenMenu' && btn.closest('#screenLevels')) {
          showScreen(levelsReturnScreen);
        } else {
          showScreen(target);
        }
      });
    });

    // Join room
    $('inputRoomCode').addEventListener('input', (e) => {
      e.target.value = global.FBWG.Network.sanitizeRoomCode(e.target.value);
    });
    $('inputRoomCode').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('btnJoinConnect').click();
    });
    $('btnJoinConnect').addEventListener('click', () => {
      global.FBWG.Audio.unlock();
      global.FBWG.Audio.playClick();
      handlers.onJoinRoom($('inputRoomCode').value);
    });

    // Lobby buttons
    $('btnCopyCode').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onCopyCode();
    });
    if ($('btnCopyLink')) {
      $('btnCopyLink').addEventListener('click', () => {
        global.FBWG.Audio.playClick();
        handlers.onCopyLink();
      });
    }
    $('btnLeaveRoom').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onLeaveRoom();
    });
    $('btnLobbyStart').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onLobbyStart();
    });

    // HUD buttons
    $('btnHudRestart').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onRestart();
    });
    $('btnHudPause').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onTogglePause();
    });

    // Pause buttons
    $('btnResume').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onResume();
    });
    $('btnPauseRestart').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onRestart();
    });
    $('btnPauseCopyCode').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onCopyCode();
    });
    $('btnPauseSettings').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      settingsReturnScreen = 'screenPause';
      showScreen('screenSettings');
    });
    $('btnPauseLevels').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      levelsReturnScreen = 'screenPause';
      showScreen('screenLevels');
    });
    $('btnPauseLeave').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onLeaveToMenu();
    });

    // Win/Lose buttons
    $('btnWinNext').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onNextLevel();
    });
    $('btnWinReplay').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onRestart();
    });
    $('btnWinMenu').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onLeaveToMenu();
    });
    $('btnLoseRetry').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onRestart();
    });
    $('btnLoseMenu').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onLeaveToMenu();
    });

    // Disconnect modal
    $('btnReconnectNow').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onReconnect();
    });
    $('btnDisconnectLeave').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      handlers.onLeaveToMenu();
    });

    // Settings inputs
    const saveAudio = () => {
      global.FBWG.Storage.updateSettings({
        volume: Number($('optVolume').value),
        sfxEnabled: $('optSfx').checked,
        ambienceEnabled: $('optAmbience').checked,
        interpolation: $('optInterp').checked,
        screenShake: $('optShake').checked,
      });
      global.FBWG.Audio.syncSettings();
    };
    ['optVolume', 'optSfx', 'optAmbience', 'optInterp', 'optShake'].forEach((id) => {
      $(id).addEventListener('input', saveAudio);
      $(id).addEventListener('change', saveAudio);
    });

    const saveTurn = () => {
      global.FBWG.Storage.updateSettings({
        turnUrl: $('optTurnUrl').value.trim(),
        turnUser: $('optTurnUser').value.trim(),
        turnCredential: $('optTurnCred').value.trim(),
      });
    };
    ['optTurnUrl', 'optTurnUser', 'optTurnCred'].forEach((id) => {
      $(id).addEventListener('change', saveTurn);
    });

    $('btnSettingsDone').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      saveAudio();
      saveTurn();
      global.FBWG.Input.cancelRebind();
      if (activeKeyBtn) {
        activeKeyBtn.classList.remove('listening');
        activeKeyBtn = null;
      }
      showScreen(settingsReturnScreen);
    });

    // Key rebinding buttons
    document.querySelectorAll('.key-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.FBWG.Audio.playClick();
        if (activeKeyBtn) {
          activeKeyBtn.classList.remove('listening');
        }
        activeKeyBtn = btn;
        btn.classList.add('listening');
        btn.textContent = 'Press key...';
        const role = btn.dataset.role;
        const action = btn.dataset.action;

        global.FBWG.Input.startRebind((newCode) => {
          btn.classList.remove('listening');
          activeKeyBtn = null;
          if (!newCode) {
            populateSettings();
            return;
          }
          // Warn gently on conflict
          const ctrls = global.FBWG.Storage.getControls();
          let conflict = false;
          ['fire', 'water'].forEach((r) => {
            ['left', 'right', 'jump'].forEach((a) => {
              if ((r !== role || a !== action) && ctrls[r][a] === newCode) {
                conflict = true;
              }
            });
          });
          global.FBWG.Storage.setControl(role, action, newCode);
          populateSettings();
          if (conflict) {
            showToast('Warning: Key is also bound to another action.');
          }
        });
      });
    });

    $('btnResetControls').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      global.FBWG.Storage.resetControls();
      populateSettings();
      showToast('Controls reset to defaults.');
    });

    $('btnResetProgress').addEventListener('click', () => {
      global.FBWG.Audio.playClick();
      global.FBWG.Storage.resetProgress();
      updateMenuStars();
      showToast('Saved progress cleared.');
    });

    // Touch controls binding
    document.querySelectorAll('.t-btn').forEach((btn) => {
      const role = btn.dataset.role;
      const action = btn.dataset.action;
      const down = (e) => {
        e.preventDefault();
        global.FBWG.Audio.unlock();
        global.FBWG.Input.setTouch(role, action, true);
      };
      const up = (e) => {
        e.preventDefault();
        global.FBWG.Input.setTouch(role, action, false);
      };
      btn.addEventListener('touchstart', down, { passive: false });
      btn.addEventListener('touchend', up, { passive: false });
      btn.addEventListener('touchcancel', up, { passive: false });
      btn.addEventListener('mousedown', down);
      btn.addEventListener('mouseup', up);
      btn.addEventListener('mouseleave', up);
    });
  }

  global.FBWG = global.FBWG || {};
  global.FBWG.UI = {
    showScreen,
    setHudVisible,
    updateHUD,
    updateLobby,
    showJoinError,
    showWinModal,
    showLoseModal,
    showPauseModal,
    showDisconnectModal,
    setupTouchControls,
    showToast,
    bindStaticHandlers,
    updateMenuStars,
  };
})(window);
