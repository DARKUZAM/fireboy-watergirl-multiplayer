/* ============================================================================
 * audio.js — Procedural Web Audio synthesizer for crisp SFX & temple ambience
 * ============================================================================ */
(function (global) {
  'use strict';

  let ctx = null;
  let masterGain = null;
  let ambienceNode = null;
  let ambienceGain = null;
  let unlocked = false;

  function getSettings() {
    return global.FBWG.Storage.getSettings();
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = getSettings().volume;
      masterGain.connect(ctx.destination);
    } catch (_) {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    unlocked = true;
    syncSettings();
  }

  function syncSettings() {
    if (!ctx || !masterGain) return;
    const s = getSettings();
    masterGain.gain.setTargetAtTime(s.volume, ctx.currentTime, 0.04);
    if (s.ambienceEnabled && s.volume > 0 && unlocked) {
      startAmbience();
    } else {
      stopAmbience();
    }
  }

  function startAmbience() {
    if (!ctx || ambienceNode) return;
    try {
      // Gentle warm temple harmonic pad
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      ambienceGain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.value = 110; // A2
      osc2.type = 'triangle';
      osc2.frequency.value = 164.81; // E3

      filter.type = 'lowpass';
      filter.frequency.value = 320;
      ambienceGain.gain.value = 0.03;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(ambienceGain);
      ambienceGain.connect(masterGain);

      osc1.start();
      osc2.start();
      ambienceNode = { osc1, osc2 };
    } catch (_) {
      // ignore
    }
  }

  function stopAmbience() {
    if (!ambienceNode) return;
    try {
      ambienceNode.osc1.stop();
      ambienceNode.osc2.stop();
    } catch (_) {}
    ambienceNode = null;
    ambienceGain = null;
  }

  function playTone(opts) {
    const s = getSettings();
    if (!s.sfxEnabled || s.volume <= 0) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;

    const now = c.currentTime + (opts.delay || 0);
    const dur = opts.duration || 0.14;
    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freq || 440, now);
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), now + dur);
    }

    const peak = opts.gain || 0.14;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playJump(role) {
    const base = role === 'fire' ? 280 : 340;
    playTone({ type: 'triangle', freq: base, endFreq: base * 2.05, duration: 0.14, gain: 0.13 });
  }

  function playLand() {
    playTone({ type: 'sine', freq: 140, endFreq: 55, duration: 0.07, gain: 0.08 });
  }

  function playGem(type) {
    if (type === 'fire') {
      playTone({ type: 'triangle', freq: 587.33, endFreq: 880, duration: 0.16, gain: 0.14 });
      playTone({ type: 'sine', freq: 880, endFreq: 1174.66, duration: 0.18, delay: 0.06, gain: 0.1 });
    } else {
      playTone({ type: 'sine', freq: 659.25, endFreq: 987.77, duration: 0.16, gain: 0.14 });
      playTone({ type: 'triangle', freq: 987.77, endFreq: 1318.51, duration: 0.18, delay: 0.06, gain: 0.1 });
    }
  }

  function playPlate(pressed) {
    if (pressed) {
      playTone({ type: 'square', freq: 240, endFreq: 320, duration: 0.08, gain: 0.06 });
    } else {
      playTone({ type: 'sine', freq: 260, endFreq: 180, duration: 0.08, gain: 0.05 });
    }
  }

  function playLever(on) {
    playTone({ type: 'triangle', freq: on ? 300 : 420, endFreq: on ? 500 : 240, duration: 0.12, gain: 0.1 });
    playTone({ type: 'square', freq: on ? 600 : 300, duration: 0.05, delay: 0.05, gain: 0.05 });
  }

  function playDoor(opening) {
    playTone({ type: 'sawtooth', freq: opening ? 110 : 165, endFreq: opening ? 175 : 95, duration: 0.2, gain: 0.05 });
  }

  function playDeath() {
    playTone({ type: 'sawtooth', freq: 260, endFreq: 75, duration: 0.34, gain: 0.14 });
    playTone({ type: 'triangle', freq: 180, endFreq: 50, duration: 0.4, delay: 0.06, gain: 0.12 });
  }

  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone({ type: 'triangle', freq: n, duration: 0.28, delay: i * 0.09, gain: 0.13 });
    });
  }

  function playExitEnter() {
    playTone({ type: 'sine', freq: 440, endFreq: 660, duration: 0.16, gain: 0.09 });
  }

  function playClick() {
    playTone({ type: 'sine', freq: 520, endFreq: 620, duration: 0.06, gain: 0.07 });
  }

  global.FBWG = global.FBWG || {};
  global.FBWG.Audio = {
    unlock,
    syncSettings,
    playJump,
    playLand,
    playGem,
    playPlate,
    playLever,
    playDoor,
    playDeath,
    playWin,
    playExitEnter,
    playClick,
  };
})(window);
