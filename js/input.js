/* ============================================================================
 * input.js — Customizable keyboard input with strict multiplayer role isolation
 * ============================================================================ */
(function (global) {
  'use strict';

  const pressed = new Set();
  const touchState = {
    fire: { left: false, right: false, jump: false },
    water: { left: false, right: false, jump: false },
  };
  let rebindCallback = null;
  let initialized = false;

  const PREVENT_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  }

  function onKeyDown(e) {
    if (rebindCallback) {
      e.preventDefault();
      e.stopPropagation();
      const cb = rebindCallback;
      rebindCallback = null;
      if (e.code === 'Escape') {
        cb(null);
      } else {
        cb(e.code);
      }
      return;
    }

    if (isEditableTarget(e.target)) return;
    if (PREVENT_KEYS.has(e.code)) {
      e.preventDefault();
    }
    pressed.add(e.code);
  }

  function onKeyUp(e) {
    pressed.delete(e.code);
  }

  function onBlur() {
    pressed.clear();
    touchState.fire.left = touchState.fire.right = touchState.fire.jump = false;
    touchState.water.left = touchState.water.right = touchState.water.jump = false;
  }

  function init() {
    if (initialized) return;
    initialized = true;
    global.addEventListener('keydown', onKeyDown, { passive: false });
    global.addEventListener('keyup', onKeyUp);
    global.addEventListener('blur', onBlur);
  }

  function getRoleInput(role) {
    const controls = global.FBWG.Storage.getControls();
    const map = controls[role];
    const t = touchState[role];
    if (!map) return { left: false, right: false, jump: false };
    return {
      left: pressed.has(map.left) || t.left,
      right: pressed.has(map.right) || t.right,
      jump: pressed.has(map.jump) || t.jump,
    };
  }

  // Strictly enforces role isolation:
  // - In 'solo': local player controls both Fireboy (WASD) & Watergirl (Arrows)
  // - In 'host': local player controls Fireboy ONLY (accepts either Fireboy keys OR Arrow keys if solo-friendly? No, prompt says "Players cannot accidentally control each other's characters", so strictly Fireboy bindings!)
  // - In 'client': local player controls Watergirl ONLY (strictly Watergirl bindings!)
  function getLocalInputs(mode) {
    if (mode === 'solo') {
      return {
        fire: getRoleInput('fire'),
        water: getRoleInput('water'),
      };
    }
    if (mode === 'host') {
      return {
        fire: getRoleInput('fire'),
        water: { left: false, right: false, jump: false },
      };
    }
    if (mode === 'client') {
      return {
        fire: { left: false, right: false, jump: false },
        water: getRoleInput('water'),
      };
    }
    return {
      fire: { left: false, right: false, jump: false },
      water: { left: false, right: false, jump: false },
    };
  }

  function setTouch(role, action, active) {
    if (touchState[role] && action in touchState[role]) {
      touchState[role][action] = Boolean(active);
    }
  }

  function startRebind(cb) {
    rebindCallback = cb;
  }

  function cancelRebind() {
    rebindCallback = null;
  }

  function clear() {
    pressed.clear();
  }

  global.FBWG = global.FBWG || {};
  global.FBWG.Input = {
    init,
    getRoleInput,
    getLocalInputs,
    setTouch,
    startRebind,
    cancelRebind,
    clear,
  };
})(window);
