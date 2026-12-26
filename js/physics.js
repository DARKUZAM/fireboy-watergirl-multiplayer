/* ============================================================================
 * physics.js — Authoritative simulation & puzzle state machine
 * Shared cleanly by Solo mode and Multiplayer Host (never trusts remote pos!)
 * ============================================================================ */
(function (global) {
  'use strict';

  const FIXED_DT = 1 / 60;
  const GRAVITY = 1520;
  const JUMP_VEL = -620;
  const MOVE_SPEED = 252;
  const GROUND_ACCEL = 2300;
  const GROUND_FRICTION = 2500;
  const ICE_ACCEL = 740;
  const ICE_FRICTION = 150;
  const AIR_ACCEL = 1550;
  const AIR_DRAG = 340;
  const MAX_FALL = 780;
  const COYOTE_TIME = 0.105;
  const JUMP_BUFFER = 0.115;

  const PLAYER_W = 28;
  const PLAYER_H = 46;
  const EXIT_W = 56;
  const EXIT_H = 74;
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
    const plates = levelDef.plates.map((p) => ({
      id: p.id,
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      color: p.color,
      pressed: false,
      depress: 0, // 0..1 visual animation
    }));

    const levers = levelDef.levers.map((l) => ({
      id: l.id,
      x: l.x,
      y: l.y,
      color: l.color,
      state: Boolean(l.state),
      angle: l.state ? 1 : -1, // visual lever arm interpolation
      cooldownFire: 0,
      cooldownWater: 0,
    }));

    const doors = levelDef.doors.map((d) => ({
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
      speed: d.speed || 185,
      open: false,
      progress: 0,
      dx: 0,
      dy: 0,
    }));

    const elevators = levelDef.elevators.map((e) => ({
      id: e.id,
      baseX: e.x,
      baseY: e.y,
      x: e.x,
      y: e.y,
      w: e.w,
      h: e.h,
      targetX: e.targetX,
      targetY: e.targetY,
      speed: e.speed || 120,
      color: e.color || '#10b981',
      activators: e.activators || [],
      require: e.require || 'any',
      active: Boolean(e.initialActive),
      progress: e.initialActive ? 1 : 0,
      dx: 0,
      dy: 0,
    }));

    const movingPlatforms = levelDef.movingPlatforms.map((m) => ({
      id: m.id,
      baseX: m.x,
      baseY: m.y,
      x: m.x,
      y: m.y,
      w: m.w,
      h: m.h,
      targetX: m.targetX,
      targetY: m.targetY,
      speed: m.speed || 90,
      waitTime: m.waitTime !== undefined ? m.waitTime : 0.35,
      color: m.color || '#94a3b8',
      dir: 1, // 1 -> toward target, -1 -> toward base
      waitTimer: m.phase ? 0 : 0,
      dx: 0,
      dy: 0,
    }));

    const gems = levelDef.gems.map((g) => ({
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

  function gatherColliders(state, levelDef) {
    const list = [];
    for (let i = 0; i < levelDef.solids.length; i++) {
      const s = levelDef.solids[i];
      list.push({ id: null, x: s.x, y: s.y, w: s.w, h: s.h, ice: s.kind === 'ice', dx: 0, dy: 0 });
    }
    for (let i = 0; i < state.doors.length; i++) {
      const d = state.doors[i];
      list.push({ id: d.id, x: d.x, y: d.y, w: d.w, h: d.h, ice: false, dx: d.dx, dy: d.dy });
    }
    for (let i = 0; i < state.elevators.length; i++) {
      const e = state.elevators[i];
      list.push({ id: e.id, x: e.x, y: e.y, w: e.w, h: e.h, ice: false, dx: e.dx, dy: e.dy });
    }
    for (let i = 0; i < state.movingPlatforms.length; i++) {
      const m = state.movingPlatforms[i];
      list.push({ id: m.id, x: m.x, y: m.y, w: m.w, h: m.h, ice: false, dx: m.dx, dy: m.dy });
    }
    return list;
  }

  function stepPlatforms(state, dt, events) {
    // 1. Update continuously moving platforms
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

    // 2. Update switch-controlled elevators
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

    // 3. Update switch-controlled doors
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

      // Safety: if a door is closing downward onto a player, pause it!
      let blocked = false;
      if (!shouldOpen && vy > 0) {
        const testRect = { x: d.x, y: d.y + Math.min(step, vy), w: d.w, h: d.h };
        ['fire', 'water'].forEach((role) => {
          const p = state.players[role];
          if (p.alive && aabbOverlap(testRect, p)) {
            blocked = true;
          }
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
  }

  function applyRiding(player, state) {
    if (!player.onGround || !player.ridingId) return;
    let carrier = null;
    for (let i = 0; i < state.elevators.length; i++) {
      if (state.elevators[i].id === player.ridingId) {
        carrier = state.elevators[i];
        break;
      }
    }
    if (!carrier) {
      for (let i = 0; i < state.movingPlatforms.length; i++) {
        if (state.movingPlatforms[i].id === player.ridingId) {
          carrier = state.movingPlatforms[i];
          break;
        }
      }
    }
    if (carrier) {
      player.x += carrier.dx;
      player.y += carrier.dy;
    }
  }

  function stepPlayer(player, input, state, levelDef, colliders, dt, events) {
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

    // Carry player smoothly with moving platform / elevator they stand on
    applyRiding(player, state);

    // Squash & stretch decay
    player.squashX = moveTowards(player.squashX, 1, 5.2 * dt);
    player.squashY = moveTowards(player.squashY, 1, 5.2 * dt);

    // Jump buffer & coyote time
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

    // Horizontal acceleration & friction (ice feels wonderfully slippery!)
    const moveDir = (right ? 1 : 0) - (left ? 1 : 0);
    if (moveDir !== 0) {
      player.facing = moveDir;
      const accel = player.onGround ? (player.onIce ? ICE_ACCEL : GROUND_ACCEL) : AIR_ACCEL;
      player.vx = moveTowards(player.vx, moveDir * MOVE_SPEED, accel * dt);
    } else {
      const fric = player.onGround ? (player.onIce ? ICE_FRICTION : GROUND_FRICTION) : AIR_DRAG;
      player.vx = moveTowards(player.vx, 0, fric * dt);
    }

    // Execute jump if buffered and within coyote window
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = JUMP_VEL;
      player.onGround = false;
      player.ridingId = null;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.squashX = 0.78;
      player.squashY = 1.24;
      if (events) {
        events.push({ type: 'jump', role: player.role, x: player.x + player.w / 2, y: player.y + player.h });
      }
    }

    // Variable jump height (short hop when releasing early)
    if (!jumpHeld && player.vy < -220) {
      player.vy += GRAVITY * 0.85 * dt;
    }

    // Gravity
    player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt);

    // Move & resolve X
    player.x += player.vx * dt;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (aabbOverlap(player, c)) {
        if (player.vx > 0) {
          player.x = c.x - player.w;
          player.vx = 0;
        } else if (player.vx < 0) {
          player.x = c.x + c.w;
          player.vx = 0;
        } else {
          // Being pushed gently sideways by a moving platform or door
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

    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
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
          // Gently keep player resting on top of rising platform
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

    // Also allow riding downward platforms smoothly without losing ground contact
    if (!player.onGround && prevVy >= 0) {
      const probe = { x: player.x + 2, y: player.y + player.h, w: player.w - 4, h: 6 };
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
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

    // Clamp to world boundaries safely
    const W = global.FBWG.Levels.WORLD_W;
    const H = global.FBWG.Levels.WORLD_H;
    player.x = Math.max(0, Math.min(W - player.w, player.x));
    player.y = Math.max(0, Math.min(H - player.h, player.y));

    // Check elemental pools
    player.inPool = null;
    const footBox = { x: player.x + 4, y: player.y + player.h - 10, w: player.w - 8, h: 12 };
    for (let i = 0; i < levelDef.pools.length; i++) {
      const pl = levelDef.pools[i];
      if (aabbOverlap(footBox, pl)) {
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
      if (g.collected) continue;
      if (g.type !== player.role) continue;
      const dist = Math.hypot(pCx - g.x, pCy - g.y);
      if (dist <= GEM_RADIUS + 18) {
        g.collected = true;
        if (g.type === 'fire') state.fireGems++;
        else state.waterGems++;
        if (events) {
          events.push({ type: 'gem', gemType: g.type, x: g.x, y: g.y });
        }
      }
    }

    // Interact with levers (walk through lever to flip with short cooldown)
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

    // Check exit door overlap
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

    // Update animation state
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
    // Decrement lever cooldowns & animate lever arm
    for (let i = 0; i < state.levers.length; i++) {
      const lv = state.levers[i];
      lv.cooldownFire = Math.max(0, lv.cooldownFire - dt);
      lv.cooldownWater = Math.max(0, lv.cooldownWater - dt);
      const targetAngle = lv.state ? 1 : -1;
      lv.angle = moveTowards(lv.angle, targetAngle, 9.5 * dt);
    }

    // Check pressure plates
    for (let i = 0; i < state.plates.length; i++) {
      const pl = state.plates[i];
      const wasPressed = pl.pressed;
      const sensor = { x: pl.x - 2, y: pl.y - 10, w: pl.w + 4, h: pl.h + 12 };
      const fireOn = state.players.fire.alive && aabbOverlap(state.players.fire, sensor);
      const waterOn = state.players.water.alive && aabbOverlap(state.players.water, sensor);
      pl.pressed = fireOn || waterOn;
      if (pl.pressed !== wasPressed && events) {
        events.push({ type: 'plate', pressed: pl.pressed, x: pl.x + pl.w / 2, y: pl.y, color: pl.color });
      }
      pl.depress = moveTowards(pl.depress, pl.pressed ? 1 : 0, 11 * dt);
    }
  }

  function step(state, levelDef, inputs, dt) {
    const events = [];
    if (state.status !== 'playing') {
      // Keep visual timers ticking gently for win/death animations
      state.players.fire.animTime += dt;
      state.players.water.animTime += dt;
      return events;
    }

    state.tick++;
    state.elapsed += dt;

    // 1. Update plates & levers first so doors/elevators respond instantaneously
    stepPlatesAndLevers(state, dt, events);
    // 2. Move platforms, elevators, doors
    stepPlatforms(state, dt, events);
    // 3. Gather fresh colliders with updated deltas
    const colliders = gatherColliders(state, levelDef);
    // 4. Step Fireboy & Watergirl independently
    stepPlayer(state.players.fire, inputs.fire, state, levelDef, colliders, dt, events);
    if (state.status === 'playing') {
      stepPlayer(state.players.water, inputs.water, state, levelDef, colliders, dt, events);
    }
    // 5. Re-evaluate pressure plates immediately after player movement
    stepPlatesAndLevers(state, 0, null);

    // 6. Check win condition — BOTH alive and standing at their own exits!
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

  // Build compact authoritative snapshot for multiplayer network transmission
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
      gm: state.gems.map((g) => (g.collected ? 1 : 0)),
    };
  }

  // Validate and apply remote host snapshot (with optional smooth interpolation)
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
    if (['playing', 'won', 'lost'].includes(snap.st)) {
      targetState.status = snap.st;
    }
    targetState.lossReason = typeof snap.lr === 'string' ? snap.lr.slice(0, 80) : '';
    targetState.fireGems = clampNum(snap.fg, targetState.fireGems, 0, targetState.fireTotal);
    targetState.waterGems = clampNum(snap.wg, targetState.waterGems, 0, targetState.waterTotal);

    ['fire', 'water'].forEach((role) => {
      const sp = snap.p && snap.p[role];
      const dp = targetState.players[role];
      if (!sp || !dp) return;
      const nx = clampNum(sp.x, dp.x, 0, W);
      const ny = clampNum(sp.y, dp.y, 0, H);
      // Snap instantly on large teleport (e.g. respawn) instead of sliding across screen
      const dist = Math.hypot(nx - dp.x, ny - dp.y);
      if (dist > 140 || !interpolate) {
        dp.x = nx;
        dp.y = ny;
      } else {
        dp.x = lerp(dp.x, nx, t);
        dp.y = lerp(dp.y, ny, t);
      }
      dp.vx = clampNum(sp.vx, dp.vx, -1200, 1200);
      dp.vy = clampNum(sp.vy, dp.vy, -1200, 1200);
      dp.facing = sp.f < 0 ? -1 : 1;
      if (['idle', 'run', 'jump', 'fall', 'dead', 'win'].includes(sp.a)) {
        dp.anim = sp.a;
      }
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
