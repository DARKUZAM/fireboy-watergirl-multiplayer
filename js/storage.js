/* ============================================================================
 * storage.js — LocalStorage persistence for progress, settings, controls, TURN
 * ============================================================================ */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'fbwg_multiplayer_save_v1';

  const DEFAULT_CONTROLS = {
    fire: {
      left: 'KeyA',
      right: 'KeyD',
      jump: 'KeyW',
    },
    water: {
      left: 'ArrowLeft',
      right: 'ArrowRight',
      jump: 'ArrowUp',
    },
  };

  const DEFAULT_SETTINGS = {
    sfxEnabled: true,
    ambienceEnabled: true,
    volume: 0.7,
    interpolation: true,
    screenShake: true,
    turnUrl: '',
    turnUser: '',
    turnCredential: '',
  };

  function createDefaultData() {
    return {
      version: 1,
      progress: {
        // levelIndex -> { completed, bestTime, fireGems, fireTotal, waterGems, waterTotal, stars }
        levels: {},
      },
      settings: Object.assign({}, DEFAULT_SETTINGS),
      controls: {
        fire: Object.assign({}, DEFAULT_CONTROLS.fire),
        water: Object.assign({}, DEFAULT_CONTROLS.water),
      },
      playerName: '',
      lastLevel: 0,
    };
  }

  function safeClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeDeep(defaults, saved) {
    const out = safeClone(defaults);
    if (!saved || typeof saved !== 'object') return out;
    if (saved.progress && typeof saved.progress.levels === 'object') {
      out.progress.levels = safeClone(saved.progress.levels);
    }
    if (saved.settings && typeof saved.settings === 'object') {
      Object.keys(DEFAULT_SETTINGS).forEach((k) => {
        if (saved.settings[k] !== undefined && typeof saved.settings[k] === typeof DEFAULT_SETTINGS[k]) {
          out.settings[k] = saved.settings[k];
        }
      });
      out.settings.volume = Math.max(0, Math.min(1, Number(out.settings.volume) || 0));
    }
    if (saved.controls && typeof saved.controls === 'object') {
      ['fire', 'water'].forEach((role) => {
        if (saved.controls[role] && typeof saved.controls[role] === 'object') {
          ['left', 'right', 'jump'].forEach((action) => {
            const val = saved.controls[role][action];
            if (typeof val === 'string' && val.length > 0 && val.length <= 24) {
              out.controls[role][action] = val;
            }
          });
        }
      });
    }
    if (typeof saved.playerName === 'string') {
      out.playerName = saved.playerName.slice(0, 20);
    }
    if (typeof saved.lastLevel === 'number' && Number.isFinite(saved.lastLevel)) {
      out.lastLevel = Math.max(0, Math.floor(saved.lastLevel));
    }
    return out;
  }

  let cache = null;

  function load() {
    if (cache) return cache;
    try {
      const raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
      if (!raw) {
        cache = createDefaultData();
        return cache;
      }
      const parsed = JSON.parse(raw);
      cache = mergeDeep(createDefaultData(), parsed);
    } catch (_) {
      cache = createDefaultData();
    }
    return cache;
  }

  function save() {
    try {
      if (global.localStorage && cache) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
      }
    } catch (_) {
      // Ignore quota / private browsing errors gracefully
    }
  }

  function getSettings() {
    return load().settings;
  }

  function updateSettings(patch) {
    const data = load();
    Object.keys(patch).forEach((k) => {
      if (k in DEFAULT_SETTINGS && typeof patch[k] === typeof DEFAULT_SETTINGS[k]) {
        data.settings[k] = patch[k];
      }
    });
    data.settings.volume = Math.max(0, Math.min(1, Number(data.settings.volume) || 0));
    save();
    return data.settings;
  }

  function getControls() {
    return load().controls;
  }

  function setControl(role, action, code) {
    if (role !== 'fire' && role !== 'water') return false;
    if (!['left', 'right', 'jump'].includes(action)) return false;
    if (typeof code !== 'string' || !code) return false;
    const data = load();
    data.controls[role][action] = code;
    save();
    return true;
  }

  function resetControls() {
    const data = load();
    data.controls = safeClone(DEFAULT_CONTROLS);
    save();
    return data.controls;
  }

  function getLevelRecord(index) {
    const levels = load().progress.levels;
    return levels[String(index)] || null;
  }

  function recordLevelComplete(index, stats) {
    const data = load();
    const key = String(index);
    const prev = data.progress.levels[key];
    const allGems = stats.fireGems >= stats.fireTotal && stats.waterGems >= stats.waterTotal;
    const fast = stats.time <= stats.parTime;
    const stars = 1 + (allGems ? 1 : 0) + (fast ? 1 : 0);

    if (!prev) {
      data.progress.levels[key] = {
        completed: true,
        bestTime: stats.time,
        fireGems: stats.fireGems,
        fireTotal: stats.fireTotal,
        waterGems: stats.waterGems,
        waterTotal: stats.waterTotal,
        stars,
      };
    } else {
      data.progress.levels[key] = {
        completed: true,
        bestTime: Math.min(prev.bestTime, stats.time),
        fireGems: Math.max(prev.fireGems || 0, stats.fireGems),
        fireTotal: stats.fireTotal,
        waterGems: Math.max(prev.waterGems || 0, stats.waterGems),
        waterTotal: stats.waterTotal,
        stars: Math.max(prev.stars || 1, stars),
      };
    }
    data.lastLevel = index;
    save();
    return { record: data.progress.levels[key], stars, allGems, fast };
  }

  function resetProgress() {
    const data = load();
    data.progress = { levels: {} };
    data.lastLevel = 0;
    save();
  }

  function getTotalStars() {
    const levels = load().progress.levels;
    let total = 0;
    Object.keys(levels).forEach((k) => {
      total += Number(levels[k].stars) || 0;
    });
    return total;
  }

  function formatKeyCode(code) {
    if (!code) return '?';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    const map = {
      ArrowLeft: '←',
      ArrowRight: '→',
      ArrowUp: '↑',
      ArrowDown: '↓',
      Space: 'Space',
      ShiftLeft: 'L-Shift',
      ShiftRight: 'R-Shift',
      ControlLeft: 'L-Ctrl',
      ControlRight: 'R-Ctrl',
      Enter: 'Enter',
    };
    return map[code] || code;
  }

  function getIceServers() {
    const settings = getSettings();
    const iceServers = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ];
    if (settings.turnUrl && settings.turnUrl.trim()) {
      const server = { urls: settings.turnUrl.trim() };
      if (settings.turnUser && settings.turnUser.trim()) {
        server.username = settings.turnUser.trim();
      }
      if (settings.turnCredential && settings.turnCredential.trim()) {
        server.credential = settings.turnCredential.trim();
      }
      iceServers.push(server);
    }
    return iceServers;
  }

  global.FBWG = global.FBWG || {};
  global.FBWG.Storage = {
    DEFAULT_CONTROLS,
    DEFAULT_SETTINGS,
    load,
    save,
    getSettings,
    updateSettings,
    getControls,
    setControl,
    resetControls,
    getLevelRecord,
    recordLevelComplete,
    resetProgress,
    getTotalStars,
    formatKeyCode,
    getIceServers,
  };
})(window);
