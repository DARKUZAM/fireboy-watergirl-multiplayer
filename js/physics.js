/* ============================================================================
 * physics.js — Authoritative simulation & puzzle state machine
 * Features: snappy platforming, coyote time, jump buffer, character-specific
 * ice physics (Fireboy slides fast, Watergirl grips tightly!), pushable stone
 * boxes that hold pressure plates, and upward air fans/wind currents!
 * ============================================================================ */
(function (global) {
  'use strict';

  const FIXED_DT = 1 / 60;
  const GRAVITY = 1540;
  const JUMP_VEL = -555; // Apex ~100px — high enough for every step, low enough to never bonk corridors!
  const MOVE_SPEED = 296;
  const GROUND_ACCEL = 2900;
  const GROUND_FRICTION = 3100;
  // Authentic Ice Temple feel: Fireboy slides quickly, Watergirl grips cleanly
  const ICE_ACCEL_FIRE = 860;
  const ICE_FRICTION_FIRE = 145;
  const ICE_SPEED_FIRE = 340;
  const ICE_ACCEL_WATER = 1750;
  const ICE_FRICTION_WATER = 1500;
  const ICE_SPEED_WATER = 276;

  const AIR_ACCEL = 2150;
  const AIR_DRAG = 260;
  const MAX_FALL = 780;
  const COYOTE_TIME = 0.125;
  const JUMP_BUFFER = 0.145;

  const PLAYER_W = 24;
  const PLAYER_H = 38;
  const EXIT_W = 54;
  const EXIT_H = 70;
  const GEM_RADIUS = 16;

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function moveTowards(cur, target, maxDelta) {
    if (cur < target) return Math.min(target, cur + maxDelta);
    if (cur > target) return Math.max(target, cur - maxDelta);
    return target;
  }

  function createPlayer(role, spawn) {
    return {
      role,
      x: spawn.x - PLAYER_W / 2,
      y: spawn.y - PLAYER_H,
      w: PLAYER_W,
      h: PLAYER_H,
      vx: 0,
      vy: 0,
      facing: role === 'fire' ? 1 : -1,
      onGround: false,
      onIce: false,
      inFan: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      prevJumpHeld: false,
      anim: 'idle', // idle | run | jump | fall | dead | win
      animTime: 0,
      squashX: 1,
      squashY: 1,
      alive: true,
      atExit: false,
      inPool: null, // 'lava' | 'water' | null
      ridingId: null,
    };
  }

  function createState(levelDef) {
    const plates = (levelDef.plates || []).map((p) => ({
      id: p.id,
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      color: p.color,
      pressed: false,
      depress: 0,
    }));

    const levers = (levelDef.levers || []).map((l) => ({
      id: l.id,
      x: l.x,
      y: l.y,
      color: l.color,
      state: Boolean(l.state),
      angle: l.state ? 1 : -1,
      cooldownFire: 0,
      cooldownWater: 0,
    }));

    const doors = (levelDef.doors || []).map((d) => ({
      id: d.id,
      baseX: d.x,
      baseY: d.y,
      x: d.x,
      y: d.y,
      w: d.w,
      h: d.h,
      color: d.color,
      openOffset: d.openOffset || { x: 0, y: -d.h + 4 },
      activators: d.activators || [],
      require: d.require || 'any',
      speed: d.speed || 195,
      open: false,
      progress: 0,
      dx: 0,
      dy: 0,
    }));

    const elevators = (levelDef.elevators || []).map((e) => ({
      id: e.id,
      baseX: e.x,
      baseY: e.y,
      x: e.x,
      y: e.y,
      w: e.w,
      h: e.h,
      targetX: e.targetX,
      targetY: e.targetY,
      speed: e.speed || 125,
      color: e.color || '#10b981',
      activators: e.activators || [],
      require: e.require || 'any',
      active: Boolean(e.initialActive),
      progress: e.initialActive ? 1 : 0,
      dx: 0,
      dy: 0,
    }));

    const movingPlatforms = (levelDef.movingPlatforms || []).map((m) => ({
      id: m.id,
      baseX: m.x,
      baseY: m.y,
      x: m.x,
      y: m.y,
      w: m.w,
      h: m.h,
      targetX: m.targetX,
      targetY: m.targetY,
      speed: m.speed || 92,
      waitTime: m.waitTime !== undefined ? m.waitTime : 0.35,
      color: m.color || '#94a3b8',
      dir: 1,
      waitTimer: 0,
      dx: 0,
      dy: 0,
    }));

    const boxes = (levelDef.boxes || []).map((b) => ({
      id: b.id,
      x: b.x,
      y: b.y,
      w: b.w || 36,
      h: b.h || 36,
      vx: 0,
      vy: 0,
      onGround: false,
      dx: 0,
      dy: 0,
    }));

    const fans = (levelDef.fans || []).map((f) => ({
      id: f.id,
      x: f.x,
      y: f.y, // top-left of wind column
      w: f.w,
      h: f.h,
      force: f.force || 1950,
      maxLift: f.maxLift || -290,
      color: f.color || '#94a3b8',
      activators: f.activators || null, // null = always on!
      require: f.require || 'any',
      active: !f.activators || f.activators.length === 0,
    }));

    const gems = (levelDef.gems || []).map((g) => ({
      id: g.id,
      x: g.x,
      y: g.y,
      type: g.type,
      collected: false,
    }));

    const fireTotal = gems.filter((g) => g.type === 'fire').length;
    const waterTotal = gems.filter((g) => g.type === 'water').length;

    return {
      levelIndex: levelDef.id,
      tick: 0,
      elapsed: 0,
      status: 'playing', // playing | won | lost
      lossReason: '',
      players: {
        fire: createPlayer('fire', levelDef.spawn.fire),
        water: createPlayer('water', levelDef.spawn.water),
      },
      plates,
      levers,
      doors,
      elevators,
      movingPlatforms,
      boxes,
      fans,
      gems,
      fireGems: 0,
      fireTotal,
      waterGems: 0,
      waterTotal,
    };
  }

  function isActivatorOn(state, id) {
    for (let i = 0; i < state.plates.length; i++) {
      if (state.plates[i].id === id) return state.plates[i].pressed;
    }
    for (let i = 0; i < state.levers.length; i++) {
      if (state.levers[i].id === id) return state.levers[i].state;
    }
    return false;
  }

  function checkActivators(state, activators, require) {
    if (!activators || activators.length === 0) return false;
    if (require === 'all') {
      return activators.every((id) => isActivatorOn(state, id));
    }
    return activators.some((id) => isActivatorOn(state, id));
  }

  function gatherStaticColliders(state, levelDef) {
    const list = [];
    for (let i = 0; i < levelDef.solids.length; i++) {
      const s = levelDef.solids[i];
      list.push({ id: null, x: s.x, y: s.y, w: s.w, h: s.h, ice: s.kind === 'ice', dx: 0, dy: 0, isBox: false });
    }
    for (let i = 0; i < state.doors.length; i++) {
      const d = state.doors[i];
      list.push({ id: d.id, x: d.x, y: d.y, w: d.w, h: d.h, ice: false, dx: d.dx, dy: d.dy, isBox: false });
    }
    for (let i = 0; i < state.elevators.length; i++) {
      const e = state.elevators[i];
      list.push({ id: e.id, x: e.x, y: e.y, w: e.w, h: e.h, ice: false, dx: e.dx, dy: e.dy, isBox: false });
    }
    for (let i = 0; i < state.movingPlatforms.length; i++) {
      const m = state.movingPlatforms[i];
      list.push({ id: m.id, x: m.x, y: m.y, w: m.w, h: m.h, ice: false, dx: m.dx, dy: m.dy, isBox: false });
    }
    return list;
  }

  function stepPlatformsAndFans(state, dt, events) {
    for (let i = 0; i < state.movingPlatforms.length; i++) {
      const m = state.movingPlatforms[i];
      const prevX = m.x;
      const prevY = m.y;

      if (m.waitTimer > 0) {
        m.waitTimer = Math.max(0, m.waitTimer - dt);
      } else {
        const destX = m.dir === 1 ? m.targetX : m.baseX;
        const destY = m.dir === 1 ? m.targetY : m.baseY;
        const vx = destX - m.x;
        const vy = destY - m.y;
        const dist = Math.hypot(vx, vy);
        const step = m.speed * dt;
        if (dist <= step || dist < 0.001) {
          m.x = destX;
          m.y = destY;
          m.dir = -m.dir;
          m.waitTimer = m.waitTime;
        } else {
          m.x += (vx / dist) * step;
          m.y += (vy / dist) * step;
        }
      }
      m.dx = m.x - prevX;
      m.dy = m.y - prevY;
    }

    for (let i = 0; i < state.elevators.length; i++) {
      const e = state.elevators[i];
      const prevX = e.x;
      const prevY = e.y;
      const shouldActive = checkActivators(state, e.activators, e.require);
      e.active = shouldActive;

      const destX = shouldActive ? e.targetX : e.baseX;
      const destY = shouldActive ? e.targetY : e.baseY;
      const vx = destX - e.x;
      const vy = destY - e.y;
      const dist = Math.hypot(vx, vy);
      const step = e.speed * dt;

      if (dist <= step || dist < 0.001) {
        e.x = destX;
        e.y = destY;
      } else {
        e.x += (vx / dist) * step;
        e.y += (vy / dist) * step;
      }

      const totalDist = Math.hypot(e.targetX - e.baseX, e.targetY - e.baseY) || 1;
      e.progress = Math.hypot(e.x - e.baseX, e.y - e.baseY) / totalDist;
      e.dx = e.x - prevX;
      e.dy = e.y - prevY;
    }

    for (let i = 0; i < state.doors.length; i++) {
      const d = state.doors[i];
      const prevX = d.x;
      const prevY = d.y;
      const wasOpen = d.open;
      const shouldOpen = checkActivators(state, d.activators, d.require);
      d.open = shouldOpen;
      if (shouldOpen !== wasOpen && events) {
        events.push({ type: 'door', open: shouldOpen, x: d.x + d.w / 2, y: d.y + d.h / 2 });
      }

      const destX = shouldOpen ? d.baseX + d.openOffset.x : d.baseX;
      const destY = shouldOpen ? d.baseY + d.openOffset.y : d.baseY;
      const vx = destX - d.x;
      const vy = destY - d.y;
      const dist = Math.hypot(vx, vy);
      const step = d.speed * dt;

      let blocked = false;
      if (!shouldOpen && vy > 0) {
        const testRect = { x: d.x, y: d.y + Math.min(step, vy), w: d.w, h: d.h };
        ['fire', 'water'].forEach((role) => {
          const p = state.players[role];
          if (p.alive && aabbOverlap(testRect, p)) blocked = true;
        });
        state.boxes.forEach((b) => {
          if (aabbOverlap(testRect, b)) blocked = true;
        });
      }

      if (!blocked) {
        if (dist <= step || dist < 0.001) {
          d.x = destX;
          d.y = destY;
        } else {
          d.x += (vx / dist) * step;
          d.y += (vy / dist) * step;
        }
      }

      const totalDist = Math.hypot(d.openOffset.x, d.openOffset.y) || 1;
      d.progress = Math.hypot(d.x - d.baseX, d.y - d.baseY) / totalDist;
      d.dx = d.x - prevX;
      d.dy = d.y - prevY;
    }

    for (let i = 0; i < state.fans.length; i++) {
      const f = state.fans[i];
      f.active = !f.activators || f.activators.length === 0
        ? true
        : checkActivators(state, f.activators, f.require);
    }
  }

  function stepBoxes(state, staticColliders, dt) {
    for (let i = 0; i < state.boxes.length; i++) {
      const b = state.boxes[i];
      const prevX = b.x;
      const prevY = b.y;

      // Apply upward fans to boxes too!
      let lifted = false;
      for (let j = 0; j < state.fans.length; j++) {
        const f = state.fans[j];
        if (f.active && aabbOverlap(b, f)) {
          b.vy = Math.max(f.maxLift * 0.72, b.vy - f.force * 0.85 * dt);
          lifted = true;
        }
      }
      if (!lifted) {
        b.vy = Math.min(MAX_FALL, b.vy + GRAVITY * dt);
      }

      b.vx = moveTowards(b.vx, 0, 1600 * dt);

      // Horizontal move & collide
      b.x += b.vx * dt;
      for (let j = 0; j < staticColliders.length; j++) {
        const c = staticColliders[j];
        if (aabbOverlap(b, c)) {
          if (b.vx > 0) b.x = c.x - b.w;
          else if (b.vx < 0) b.x = c.x + c.w;
          b.vx = 0;
        }
      }

      // Vertical move & collide
      b.y += b.vy * dt;
      b.onGround = false;
      for (let j = 0; j < staticColliders.length; j++) {
        const c = staticColliders[j];
        if (aabbOverlap(b, c)) {
          if (b.vy > 0) {
            b.y = c.y - b.h;
            b.vy = 0;
            b.onGround = true;
            if (c.dx) b.x += c.dx;
          } else if (b.vy < 0) {
            b.y = c.y + c.h;
            b.vy = 0;
          }
        }
      }

      const W = global.FBWG.Levels.WORLD_W;
      const H = global.FBWG.Levels.WORLD_H;
      b.x = Math.max(24, Math.min(W - 24 - b.w, b.x));
      b.y = Math.max(24, Math.min(H - 24 - b.h, b.y));
      b.dx = b.x - prevX;
      b.dy = b.y - prevY;
    }
  }

  function applyRiding(player, state) {
    if (!player.onGround || !player.ridingId) return;
    let carrier = null;
    for (let i = 0; i < state.elevators.length; i++) {
      if (state.elevators[i].id === player.ridingId) { carrier = state.elevators[i]; break; }
    }
    if (!carrier) {
      for (let i = 0; i < state.movingPlatforms.length; i++) {
        if (state.movingPlatforms[i].id === player.ridingId) { carrier = state.movingPlatforms[i]; break; }
      }
    }
    if (!carrier) {
      for (let i = 0; i < state.boxes.length; i++) {
        if (state.boxes[i].id === player.ridingId) { carrier = state.boxes[i]; break; }
      }
    }
    if (carrier) {
      player.x += carrier.dx;
      player.y += carrier.dy;
    }
  }

  function tryPushBox(box, pushDeltaX, staticColliders) {
    const nextX = box.x + pushDeltaX;
    const test = { x: nextX, y: box.y + 1, w: box.w, h: box.h - 2 };
    for (let i = 0; i < staticColliders.length; i++) {
      if (aabbOverlap(test, staticColliders[i])) {
        return false;
      }
    }
    box.x = nextX;
    return true;
  }

  function stepPlayer(player, input, state, levelDef, staticColliders, dt, events) {
    if (!player.alive) {
      player.anim = 'dead';
      player.animTime += dt;
      return;
    }

    const left = Boolean(input && input.left);
    const right = Boolean(input && input.right);
    const jumpHeld = Boolean(input && input.jump);
    const jumpJustPressed = jumpHeld && !player.prevJumpHeld;
    player.prevJumpHeld = jumpHeld;

    applyRiding(player, state);

    player.squashX = moveTowards(player.squashX, 1, 5.5 * dt);
    player.squashY = moveTowards(player.squashY, 1, 5.5 * dt);

    if (jumpJustPressed) {
      player.jumpBufferTimer = JUMP_BUFFER;
    } else {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    }

    if (player.onGround) {
      player.coyoteTimer = COYOTE_TIME;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    // Horizontal acceleration & speed (authentic character-specific ice physics!)
    const moveDir = (right ? 1 : 0) - (left ? 1 : 0);
    let maxSpd = MOVE_SPEED;
    let accel = AIR_ACCEL;
    let fric = AIR_DRAG;

    if (player.onGround) {
      if (player.onIce) {
        if (player.role === 'fire') {
          maxSpd = ICE_SPEED_FIRE;
          accel = ICE_ACCEL_FIRE;
          fric = ICE_FRICTION_FIRE;
        } else {
          maxSpd = ICE_SPEED_WATER;
          accel = ICE_ACCEL_WATER;
          fric = ICE_FRICTION_WATER;
        }
      } else {
        accel = GROUND_ACCEL;
        fric = GROUND_FRICTION;
      }
    }

    if (moveDir !== 0) {
      player.facing = moveDir;
      // Snappy turn-around bonus on normal ground
      const reversing = player.onGround && !player.onIce && player.vx * moveDir < 0;
      player.vx = moveTowards(player.vx, moveDir * maxSpd, accel * (reversing ? 1.8 : 1) * dt);
    } else {
      player.vx = moveTowards(player.vx, 0, fric * dt);
    }

    // Execute jump
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = JUMP_VEL;
      player.onGround = false;
      player.ridingId = null;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.squashX = 0.76;
      player.squashY = 1.26;
      if (events) {
        events.push({ type: 'jump', role: player.role, x: player.x + player.w / 2, y: player.y + player.h });
      }
    }

    // Variable jump height (short hop when releasing early)
    if (!jumpHeld && player.vy < -230 && !player.inFan) {
      player.vy += GRAVITY * 0.9 * dt;
    }

    // Check upward wind fans!
    player.inFan = false;
    for (let i = 0; i < state.fans.length; i++) {
      const f = state.fans[i];
      if (f.active && aabbOverlap(player, f)) {
        player.vy = Math.max(f.maxLift, player.vy - f.force * dt);
        player.inFan = true;
        player.onGround = false;
      }
    }

    // Apply gravity (slightly gentler inside active fan)
    if (!player.inFan) {
      player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt);
    } else {
      player.vy = Math.min(180, player.vy + GRAVITY * 0.25 * dt);
    }

    // Build full collider list including pushable boxes
    const allColliders = staticColliders.concat(
      state.boxes.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, ice: false, dx: b.dx, dy: b.dy, isBox: true, ref: b }))
    );

    // Move & resolve X (pushing stone boxes smoothly!)
    player.x += player.vx * dt;
    for (let i = 0; i < allColliders.length; i++) {
      const c = allColliders[i];
      if (aabbOverlap(player, c)) {
        if (c.isBox && Math.abs(player.vx) > 5) {
          const pushAmt = player.vx > 0
            ? (player.x + player.w) - c.x
            : player.x - (c.x + c.w);
          const cappedPush = Math.sign(pushAmt) * Math.min(Math.abs(pushAmt), 140 * dt);
          if (tryPushBox(c.ref, cappedPush, staticColliders)) {
            c.x = c.ref.x;
            if (player.vx > 0) player.x = c.x - player.w;
            else player.x = c.x + c.w;
            player.vx *= 0.65; // weighty crate resistance!
            continue;
          }
        }
        if (player.vx > 0) {
          player.x = c.x - player.w;
          player.vx = 0;
        } else if (player.vx < 0) {
          player.x = c.x + c.w;
          player.vx = 0;
        } else {
          const overlapL = (player.x + player.w) - c.x;
          const overlapR = (c.x + c.w) - player.x;
          if (overlapL < overlapR) player.x = c.x - player.w;
          else player.x = c.x + c.w;
        }
      }
    }

    // Move & resolve Y
    const wasOnGround = player.onGround;
    const prevVy = player.vy;
    player.y += player.vy * dt;
    player.onGround = false;
    player.onIce = false;
    player.ridingId = null;

    // Ceiling head-bump forgiveness: don't slam velocity immediately to full downward drag;
    // keep smooth glide so low-ceiling jumps still carry cleanly across pools!
    for (let i = 0; i < allColliders.length; i++) {
      const c = allColliders[i];
      if (aabbOverlap(player, c)) {
        if (player.vy > 0) {
          player.y = c.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.onIce = Boolean(c.ice);
          player.ridingId = c.id;
        } else if (player.vy < 0) {
          player.y = c.y + c.h;
          player.vy = 0;
        } else {
          const distTop = Math.abs((player.y + player.h) - c.y);
          if (distTop < 18) {
            player.y = c.y - player.h;
            player.onGround = true;
            player.onIce = Boolean(c.ice);
            player.ridingId = c.id;
          }
        }
      }
    }

    // Stick to downward-moving platforms cleanly
    if (!player.onGround && prevVy >= 0) {
      const probe = { x: player.x + 2, y: player.y + player.h, w: player.w - 4, h: 6 };
      for (let i = 0; i < allColliders.length; i++) {
        const c = allColliders[i];
        if (c.dy > 0 && aabbOverlap(probe, c)) {
          player.y = c.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.onIce = Boolean(c.ice);
          player.ridingId = c.id;
          break;
        }
      }
    }

    if (!wasOnGround && player.onGround && prevVy > 180) {
      player.squashX = 1.24;
      player.squashY = 0.78;
      if (events) {
        events.push({ type: 'land', role: player.role, x: player.x + player.w / 2, y: player.y + player.h });
      }
    }

    const W = global.FBWG.Levels.WORLD_W;
    const H = global.FBWG.Levels.WORLD_H;
    player.x = Math.max(0, Math.min(W - player.w, player.x));
    player.y = Math.max(0, Math.min(H - player.h, player.y));

    // Check elemental pools (forgiving inner hitbox so dry metal rims NEVER kill!)
    player.inPool = null;
    const footBox = { x: player.x + 6, y: player.y + player.h - 7, w: player.w - 12, h: 8 };
    for (let i = 0; i < levelDef.pools.length; i++) {
      const pl = levelDef.pools[i];
      const liquidBox = { x: pl.x + 8, y: pl.y + 3, w: Math.max(8, pl.w - 16), h: Math.max(6, pl.h - 2) };
      if (aabbOverlap(footBox, liquidBox)) {
        if (pl.type === 'toxic') {
          killPlayer(player, state, 'toxic', events);
          return;
        }
        if (player.role === 'fire' && pl.type === 'water') {
          killPlayer(player, state, 'water', events);
          return;
        }
        if (player.role === 'water' && pl.type === 'lava') {
          killPlayer(player, state, 'lava', events);
          return;
        }
        player.inPool = pl.type;
      }
    }

    // Collect elemental gems
    const pCx = player.x + player.w / 2;
    const pCy = player.y + player.h / 2;
    for (let i = 0; i < state.gems.length; i++) {
      const g = state.gems[i];
      if (g.collected || g.type !== player.role) continue;
      if (Math.hypot(pCx - g.x, pCy - g.y) <= GEM_RADIUS + 18) {
        g.collected = true;
        if (g.type === 'fire') state.fireGems++;
        else state.waterGems++;
        if (events) {
          events.push({ type: 'gem', gemType: g.type, x: g.x, y: g.y });
        }
      }
    }

    // Toggle levers
    for (let i = 0; i < state.levers.length; i++) {
      const lv = state.levers[i];
      const cdKey = player.role === 'fire' ? 'cooldownFire' : 'cooldownWater';
      if (lv[cdKey] > 0) continue;
      const leverBox = { x: lv.x - 18, y: lv.y - 44, w: 36, h: 44 };
      if (aabbOverlap(player, leverBox)) {
        lv.state = !lv.state;
        lv[cdKey] = 0.55;
        if (events) {
          events.push({ type: 'lever', on: lv.state, x: lv.x, y: lv.y - 26, color: lv.color });
        }
      }
    }

    // Check exit door
    const exitPos = levelDef.exits[player.role];
    const exitRect = {
      x: exitPos.x - EXIT_W * 0.4,
      y: exitPos.y - EXIT_H + 6,
      w: EXIT_W * 0.8,
      h: EXIT_H - 6,
    };
    const wasAtExit = player.atExit;
    player.atExit = player.onGround && aabbOverlap(player, exitRect);
    if (player.atExit && !wasAtExit && events) {
      events.push({ type: 'exit', role: player.role, x: exitPos.x, y: exitPos.y - EXIT_H / 2 });
    }

    player.animTime += dt;
    if (player.atExit && Math.abs(player.vx) < 20) {
      player.anim = 'win';
    } else if (!player.onGround) {
      player.anim = player.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(player.vx) > 22) {
      player.anim = 'run';
    } else {
      player.anim = 'idle';
    }
  }

  function killPlayer(player, state, reason, events) {
    if (!player.alive) return;
    player.alive = false;
    player.anim = 'dead';
    player.animTime = 0;
    state.status = 'lost';
    state.lossReason =
      reason === 'toxic'
        ? (player.role === 'fire' ? 'Fireboy' : 'Watergirl') + ' fell into toxic acid!'
        : reason === 'water'
          ? 'Fireboy touched water!'
          : 'Watergirl touched lava!';
    if (events) {
      events.push({
        type: 'death',
        role: player.role,
        reason,
        x: player.x + player.w / 2,
        y: player.y + player.h / 2,
      });
    }
  }

  function stepPlatesAndLevers(state, dt, events) {
    for (let i = 0; i < state.levers.length; i++) {
      const lv = state.levers[i];
      lv.cooldownFire = Math.max(0, lv.cooldownFire - dt);
      lv.cooldownWater = Math.max(0, lv.cooldownWater - dt);
      const targetAngle = lv.state ? 1 : -1;
      lv.angle = moveTowards(lv.angle, targetAngle, 9.5 * dt);
    }

    for (let i = 0; i < state.plates.length; i++) {
      const pl = state.plates[i];
      const wasPressed = pl.pressed;
      const sensor = { x: pl.x - 2, y: pl.y - 10, w: pl.w + 4, h: pl.h + 12 };
      const fireOn = state.players.fire.alive && aabbOverlap(state.players.fire, sensor);
      const waterOn = state.players.water.alive && aabbOverlap(state.players.water, sensor);
      const boxOn = state.boxes.some((b) => aabbOverlap(b, sensor));
      pl.pressed = fireOn || waterOn || boxOn;
      if (pl.pressed !== wasPressed && events) {
        events.push({ type: 'plate', pressed: pl.pressed, x: pl.x + pl.w / 2, y: pl.y, color: pl.color });
      }
      pl.depress = moveTowards(pl.depress, pl.pressed ? 1 : 0, 11 * dt);
    }
  }

  function step(state, levelDef, inputs, dt) {
    const events = [];
    if (state.status !== 'playing') {
      state.players.fire.animTime += dt;
      state.players.water.animTime += dt;
      return events;
    }

    state.tick++;
    state.elapsed += dt;

    stepPlatesAndLevers(state, dt, events);
    stepPlatformsAndFans(state, dt, events);
    const staticColliders = gatherStaticColliders(state, levelDef);
    stepBoxes(state, staticColliders, dt);
    stepPlayer(state.players.fire, inputs.fire, state, levelDef, staticColliders, dt, events);
    if (state.status === 'playing') {
      stepPlayer(state.players.water, inputs.water, state, levelDef, staticColliders, dt, events);
    }
    stepPlatesAndLevers(state, 0, null);

    if (
      state.status === 'playing' &&
      state.players.fire.alive &&
      state.players.water.alive &&
      state.players.fire.atExit &&
      state.players.water.atExit
    ) {
      state.status = 'won';
      state.players.fire.anim = 'win';
      state.players.water.anim = 'win';
      events.push({ type: 'win' });
    }

    return events;
  }

  function serializeSnapshot(state) {
    const round1 = (n) => Math.round(n * 10) / 10;
    const round2 = (n) => Math.round(n * 100) / 100;
    const serPlayer = (p) => ({
      x: round1(p.x),
      y: round1(p.y),
      vx: round1(p.vx),
      vy: round1(p.vy),
      f: p.facing,
      a: p.anim,
      at: round2(p.animTime),
      sx: round2(p.squashX),
      sy: round2(p.squashY),
      al: p.alive ? 1 : 0,
      ex: p.atExit ? 1 : 0,
      ip: p.inPool,
    });

    return {
      li: state.levelIndex,
      tk: state.tick,
      el: round2(state.elapsed),
      st: state.status,
      lr: state.lossReason,
      fg: state.fireGems,
      wg: state.waterGems,
      p: {
        fire: serPlayer(state.players.fire),
        water: serPlayer(state.players.water),
      },
      pl: state.plates.map((x) => (x.pressed ? 1 : 0)),
      lv: state.levers.map((x) => (x.state ? 1 : 0)),
      dr: state.doors.map((d) => [round1(d.x), round1(d.y), d.open ? 1 : 0]),
      ev: state.elevators.map((e) => [round1(e.x), round1(e.y), e.active ? 1 : 0]),
      mp: state.movingPlatforms.map((m) => [round1(m.x), round1(m.y)]),
      bx: state.boxes.map((b) => [round1(b.x), round1(b.y)]),
      fn: state.fans.map((f) => (f.active ? 1 : 0)),
      gm: state.gems.map((g) => (g.collected ? 1 : 0)),
    };
  }

  function applySnapshot(targetState, snap, interpolate, alpha) {
    if (!snap || typeof snap !== 'object') return false;
    if (snap.li !== targetState.levelIndex) return false;
    const t = interpolate ? Math.max(0.05, Math.min(1, alpha || 0.35)) : 1;

    const lerp = (a, b, f) => a + (b - a) * f;
    const clampNum = (v, fallback, min, max) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return fallback;
      return Math.max(min, Math.min(max, n));
    };

    const W = global.FBWG.Levels.WORLD_W;
    const H = global.FBWG.Levels.WORLD_H;

    targetState.tick = Number(snap.tk) || targetState.tick;
    targetState.elapsed = clampNum(snap.el, targetState.elapsed, 0, 99999);
    if (['playing', 'won', 'lost'].includes(snap.st)) targetState.status = snap.st;
    targetState.lossReason = typeof snap.lr === 'string' ? snap.lr.slice(0, 80) : '';
    targetState.fireGems = clampNum(snap.fg, targetState.fireGems, 0, targetState.fireTotal);
    targetState.waterGems = clampNum(snap.wg, targetState.waterGems, 0, targetState.waterTotal);

    ['fire', 'water'].forEach((role) => {
      const sp = snap.p && snap.p[role];
      const dp = targetState.players[role];
      if (!sp || !dp) return;
      const nx = clampNum(sp.x, dp.x, 0, W);
      const ny = clampNum(sp.y, dp.y, 0, H);
      if (Math.hypot(nx - dp.x, ny - dp.y) > 140 || !interpolate) {
        dp.x = nx;
        dp.y = ny;
      } else {
        dp.x = lerp(dp.x, nx, t);
        dp.y = lerp(dp.y, ny, t);
      }
      dp.vx = clampNum(sp.vx, dp.vx, -1200, 1200);
      dp.vy = clampNum(sp.vy, dp.vy, -1200, 1200);
      dp.facing = sp.f < 0 ? -1 : 1;
      if (['idle', 'run', 'jump', 'fall', 'dead', 'win'].includes(sp.a)) dp.anim = sp.a;
      dp.animTime = clampNum(sp.at, dp.animTime, 0, 999999);
      dp.squashX = clampNum(sp.sx, 1, 0.5, 1.8);
      dp.squashY = clampNum(sp.sy, 1, 0.5, 1.8);
      dp.alive = Boolean(sp.al);
      dp.atExit = Boolean(sp.ex);
      dp.inPool = sp.ip === 'lava' || sp.ip === 'water' ? sp.ip : null;
    });

    if (Array.isArray(snap.pl)) {
      for (let i = 0; i < targetState.plates.length && i < snap.pl.length; i++) {
        targetState.plates[i].pressed = Boolean(snap.pl[i]);
        targetState.plates[i].depress = lerp(targetState.plates[i].depress, targetState.plates[i].pressed ? 1 : 0, Math.min(1, t * 1.4));
      }
    }
    if (Array.isArray(snap.lv)) {
      for (let i = 0; i < targetState.levers.length && i < snap.lv.length; i++) {
        targetState.levers[i].state = Boolean(snap.lv[i]);
        targetState.levers[i].angle = lerp(targetState.levers[i].angle, targetState.levers[i].state ? 1 : -1, Math.min(1, t * 1.3));
      }
    }
    if (Array.isArray(snap.dr)) {
      for (let i = 0; i < targetState.doors.length && i < snap.dr.length; i++) {
        const sd = snap.dr[i];
        if (!Array.isArray(sd)) continue;
        targetState.doors[i].x = lerp(targetState.doors[i].x, clampNum(sd[0], targetState.doors[i].x, -200, W + 200), t);
        targetState.doors[i].y = lerp(targetState.doors[i].y, clampNum(sd[1], targetState.doors[i].y, -200, H + 200), t);
        targetState.doors[i].open = Boolean(sd[2]);
      }
    }
    if (Array.isArray(snap.ev)) {
      for (let i = 0; i < targetState.elevators.length && i < snap.ev.length; i++) {
        const se = snap.ev[i];
        if (!Array.isArray(se)) continue;
        targetState.elevators[i].x = lerp(targetState.elevators[i].x, clampNum(se[0], targetState.elevators[i].x, -200, W + 200), t);
        targetState.elevators[i].y = lerp(targetState.elevators[i].y, clampNum(se[1], targetState.elevators[i].y, -200, H + 200), t);
        targetState.elevators[i].active = Boolean(se[2]);
      }
    }
    if (Array.isArray(snap.mp)) {
      for (let i = 0; i < targetState.movingPlatforms.length && i < snap.mp.length; i++) {
        const sm = snap.mp[i];
        if (!Array.isArray(sm)) continue;
        targetState.movingPlatforms[i].x = lerp(targetState.movingPlatforms[i].x, clampNum(sm[0], targetState.movingPlatforms[i].x, -200, W + 200), t);
        targetState.movingPlatforms[i].y = lerp(targetState.movingPlatforms[i].y, clampNum(sm[1], targetState.movingPlatforms[i].y, -200, H + 200), t);
      }
    }
    if (Array.isArray(snap.bx)) {
      for (let i = 0; i < targetState.boxes.length && i < snap.bx.length; i++) {
        const sb = snap.bx[i];
        if (!Array.isArray(sb)) continue;
        targetState.boxes[i].x = lerp(targetState.boxes[i].x, clampNum(sb[0], targetState.boxes[i].x, 0, W), t);
        targetState.boxes[i].y = lerp(targetState.boxes[i].y, clampNum(sb[1], targetState.boxes[i].y, 0, H), t);
      }
    }
    if (Array.isArray(snap.fn)) {
      for (let i = 0; i < targetState.fans.length && i < snap.fn.length; i++) {
        targetState.fans[i].active = Boolean(snap.fn[i]);
      }
    }
    if (Array.isArray(snap.gm)) {
      for (let i = 0; i < targetState.gems.length && i < snap.gm.length; i++) {
        targetState.gems[i].collected = Boolean(snap.gm[i]);
      }
    }

    return true;
  }

  global.FBWG = global.FBWG || {};
  global.FBWG.Physics = {
    FIXED_DT,
    GRAVITY,
    JUMP_VEL,
    MOVE_SPEED,
    PLAYER_W,
    PLAYER_H,
    EXIT_W,
    EXIT_H,
    GEM_RADIUS,
    createState,
    step,
    serializeSnapshot,
    applySnapshot,
  };
})(window);
