/* ============================================================================
 * input.js — Responsive controls with WASD + Arrows + Space in Multiplayer,
 * customizable keybinds, and strict multiplayer role isolation.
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

  function getSoloRoleInput(role) {
    const controls = global.FBWG.Storage.getControls();
    const map = controls[role];
    const t = touchState[role];
    if (!map) return { left: false, right: false, jump: false };

    // Extra convenience secondary jump keys in solo mode without causing conflicts
    const extraJump = role === 'water' ? pressed.has('Space') : pressed.has('ShiftLeft');

    return {
      left: pressed.has(map.left) || t.left,
      right: pressed.has(map.right) || t.right,
      jump: pressed.has(map.jump) || extraJump || t.jump,
    };
  }

  // In Multiplayer, EACH player is on their own keyboard & controls ONLY their own hero!
  // So EVERY player can use WASD, Arrow Keys, AND Spacebar seamlessly!
  function getUniversalOnlineInput(role) {
    const controls = global.FBWG.Storage.getControls();
    const map = controls[role] || {};
    const t = touchState[role];
    return {
      left: pressed.has('KeyA') || pressed.has('ArrowLeft') || (map.left && pressed.has(map.left)) || t.left,
      right: pressed.has('KeyD') || pressed.has('ArrowRight') || (map.right && pressed.has(map.right)) || t.right,
      jump:
        pressed.has('Space') ||
        pressed.has('KeyW') ||
        pressed.has('ArrowUp') ||
        (map.jump && pressed.has(map.jump)) ||
        t.jump,
    };
  }

  // Strictly enforces role isolation:
  // - 'solo':   Fireboy = A/D/W (+L-Shift), Watergirl = Arrows (+Space)
  // - 'host':   Fireboy ONLY (using WASD, Arrows, OR Space!)
  // - 'client': Watergirl ONLY (using WASD, Arrows, OR Space!)
  function getLocalInputs(mode) {
    if (mode === 'solo') {
      return {
        fire: getSoloRoleInput('fire'),
        water: getSoloRoleInput('water'),
      };
    }
    if (mode === 'host') {
      return {
        fire: getUniversalOnlineInput('fire'),
        water: { left: false, right: false, jump: false },
      };
    }
    if (mode === 'client') {
      return {
        fire: { left: false, right: false, jump: false },
        water: getUniversalOnlineInput('water'),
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

  function isJumpPressed() {
    return pressed.has('Space') || pressed.has('Enter');
  }

  global.FBWG = global.FBWG || {};
  global.FBWG.Input = {
    init,
    getLocalInputs,
    setTouch,
    startRebind,
    cancelRebind,
    clear,
    isJumpPressed,
  };
})(window);
