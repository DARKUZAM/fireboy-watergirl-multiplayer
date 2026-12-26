/* ============================================================================
 * renderer.js — High-craft 2D cartoon Canvas renderer with 5 temple themes,
 * animated elemental pools, expressive character rigs, conduits & particles.
 * ============================================================================ */
(function (global) {
  'use strict';

  const THEMES = {
    forest: {
      bgTop: '#162922',
      bgBottom: '#0c1814',
      pillar: '#1f352a',
      pillarHi: '#2c4a3b',
      stone: '#485249',
      stoneDark: '#2e3630',
      stoneHi: '#6d7a6c',
      moss: '#3f8f47',
      mossHi: '#74d15f',
      rayColor: 'rgba(180, 255, 190, 0.055)',
      moteColor: 'rgba(190, 255, 160, 0.55)',
      accent: '#4ade80',
      archColor: '#1a2f26',
    },
    light: {
      bgTop: '#2d2619',
      bgBottom: '#16120c',
      pillar: '#3d3320',
      pillarHi: '#594a2d',
      stone: '#6b5c43',
      stoneDark: '#443928',
      stoneHi: '#a38f68',
      moss: '#d4a64a',
      mossHi: '#fde08a',
      rayColor: 'rgba(255, 224, 130, 0.09)',
      moteColor: 'rgba(255, 232, 150, 0.65)',
      accent: '#fbbf24',
      archColor: '#332918',
    },
    ice: {
      bgTop: '#12293d',
      bgBottom: '#0a1826',
      pillar: '#1d3c56',
      pillarHi: '#2f5d80',
      stone: '#4a6b85',
      stoneDark: '#2b4357',
      stoneHi: '#9bd2f2',
      moss: '#7dd3fc',
      mossHi: '#e0f2fe',
      rayColor: 'rgba(186, 230, 253, 0.08)',
      moteColor: 'rgba(224, 242, 254, 0.72)',
      accent: '#38bdf8',
      archColor: '#163149',
    },
    crystal: {
      bgTop: '#22163b',
      bgBottom: '#110a21',
      pillar: '#322052',
      pillarHi: '#4e317a',
      stone: '#52446e',
      stoneDark: '#302645',
      stoneHi: '#9d87c9',
      moss: '#c084fc',
      mossHi: '#f0abfc',
      rayColor: 'rgba(232, 121, 249, 0.07)',
      moteColor: 'rgba(244, 171, 255, 0.65)',
      accent: '#e879f9',
      archColor: '#281a44',
    },
    ancient: {
      bgTop: '#2c1816',
      bgBottom: '#120a0a',
      pillar: '#42231e',
      pillarHi: '#63352b',
      stone: '#624b41',
      stoneDark: '#382923',
      stoneHi: '#a68572',
      moss: '#d97706',
      mossHi: '#fcd34d',
      rayColor: 'rgba(253, 186, 116, 0.07)',
      moteColor: 'rgba(255, 196, 110, 0.6)',
      accent: '#f59e0b',
      archColor: '#361c18',
    },
  };

  let particles = [];
  let ambientMotes = [];
  let shakeTime = 0;
  let shakeMag = 0;
  let time = 0;
  let currentThemeKey = '';

  function seedMotes(themeKey) {
    currentThemeKey = themeKey;
    ambientMotes = [];
    for (let i = 0; i < 34; i++) {
      ambientMotes.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        r: 1.4 + Math.random() * 2.6,
        vx: (Math.random() - 0.5) * 14,
        vy: themeKey === 'ice' ? 18 + Math.random() * 24 : -8 - Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function addShake(mag, duration) {
    if (!global.FBWG.Storage.getSettings().screenShake) return;
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, duration);
  }

  function spawnParticles(x, y, color, count, opts) {
    const o = opts || {};
    for (let i = 0; i < count; i++) {
      const ang = (o.angle !== undefined ? o.angle : Math.random() * Math.PI * 2) + (Math.random() - 0.5) * (o.spread || Math.PI * 2);
      const spd = (o.speedMin || 30) + Math.random() * (o.speedMax || 120);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (o.upBias || 0),
        life: (o.lifeMin || 0.25) + Math.random() * (o.lifeMax || 0.45),
        maxLife: 0.7,
        r: (o.rMin || 2.5) + Math.random() * (o.rMax || 4),
        color,
        gravity: o.gravity !== undefined ? o.gravity : 240,
      });
      particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
    }
  }

  function emitEventFX(evt) {
    if (!evt) return;
    switch (evt.type) {
      case 'jump':
        spawnParticles(evt.x, evt.y, evt.role === 'fire' ? '#fb923c' : '#38bdf8', 7, {
          speedMin: 20, speedMax: 70, gravity: 180, lifeMin: 0.18, lifeMax: 0.28, rMin: 2, rMax: 3.5,
        });
        break;
      case 'land':
        spawnParticles(evt.x, evt.y, 'rgba(220,220,220,0.65)', 5, {
          speedMin: 25, speedMax: 65, gravity: 120, lifeMin: 0.15, lifeMax: 0.25, rMin: 2, rMax: 3,
        });
        break;
      case 'gem':
        spawnParticles(evt.x, evt.y, evt.gemType === 'fire' ? '#fb923c' : '#38bdf8', 18, {
          speedMin: 40, speedMax: 165, gravity: 80, lifeMin: 0.3, lifeMax: 0.55, rMin: 2.5, rMax: 5.5,
        });
        spawnParticles(evt.x, evt.y, '#ffffff', 6, {
          speedMin: 30, speedMax: 90, gravity: 0, lifeMin: 0.2, lifeMax: 0.35, rMin: 2, rMax: 3.5,
        });
        break;
      case 'plate':
        spawnParticles(evt.x, evt.y, evt.color || '#f59e0b', evt.pressed ? 8 : 4, {
          speedMin: 20, speedMax: 70, upBias: 40, gravity: 140, lifeMin: 0.2, lifeMax: 0.3,
        });
        break;
      case 'lever':
        spawnParticles(evt.x, evt.y, evt.color || '#fbbf24', 12, {
          speedMin: 35, speedMax: 110, gravity: 120, lifeMin: 0.22, lifeMax: 0.4,
        });
        addShake(2.2, 0.08);
        break;
      case 'door':
        addShake(2.6, 0.12);
        break;
      case 'death':
        spawnParticles(
          evt.x,
          evt.y,
          evt.reason === 'toxic' ? '#4ade80' : evt.role === 'fire' ? '#f97316' : '#38bdf8',
          32,
          { speedMin: 50, speedMax: 210, upBias: 80, gravity: 300, lifeMin: 0.35, lifeMax: 0.75, rMin: 3, rMax: 7 }
        );
        spawnParticles(evt.x, evt.y, '#fef08a', 12, {
          speedMin: 30, speedMax: 130, upBias: 90, gravity: 80, lifeMin: 0.3, lifeMax: 0.55,
        });
        addShake(8, 0.32);
        break;
      case 'exit':
        spawnParticles(evt.x, evt.y, evt.role === 'fire' ? '#fdba74' : '#7dd3fc', 16, {
          speedMin: 30, speedMax: 110, upBias: 60, gravity: -40, lifeMin: 0.3, lifeMax: 0.6,
        });
        break;
      case 'win':
        for (let i = 0; i < 4; i++) {
          spawnParticles(320 + i * 210, 170, i % 2 === 0 ? '#fb923c' : '#38bdf8', 22, {
            speedMin: 50, speedMax: 220, upBias: 100, gravity: 180, lifeMin: 0.5, lifeMax: 1.0,
          });
        }
        addShake(4, 0.18);
        break;
    }
  }

  function clearParticles() {
    particles = [];
    shakeTime = 0;
    shakeMag = 0;
  }

  function emitTrailForState(state, levelDef) {
    if (!state || !levelDef) return;
    ['fire', 'water'].forEach((role) => {
      const p = state.players[role];
      if (!p || !p.alive) return;
      if (Math.abs(p.vx) > 95 && p.anim !== 'jump' && p.anim !== 'fall' && Math.random() < 0.35) {
        const col = p.onIce && role === 'fire'
          ? '#f1f5f9'
          : role === 'fire'
            ? '#fb923c'
            : '#38bdf8';
        particles.push({
          x: p.x + p.w / 2 + (Math.random() - 0.5) * 12,
          y: p.y + p.h - 3,
          vx: -p.vx * 0.12 + (Math.random() - 0.5) * 18,
          vy: -15 - Math.random() * 25,
          life: 0.26 + Math.random() * 0.16,
          maxLife: 0.42,
          r: p.onIce && role === 'fire' ? 3.6 : 2.2,
          color: col,
          gravity: p.onIce && role === 'fire' ? -50 : 40,
        });
      }
    });
  }

  function updateEffects(dt, levelDef) {
    time += dt;
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMag = 0;
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Update ambient motes
    if (levelDef && currentThemeKey !== levelDef.theme) {
      seedMotes(levelDef.theme);
    }
    for (let i = 0; i < ambientMotes.length; i++) {
      const m = ambientMotes[i];
      m.x += (m.vx + Math.sin(time * 0.9 + m.phase) * 9) * dt;
      m.y += m.vy * dt;
      if (m.y < -10) m.y = 730;
      if (m.y > 730) m.y = -10;
      if (m.x < -10) m.x = 1290;
      if (m.x > 1290) m.x = -10;
    }

    // Occasional pool bubbles / embers
    if (levelDef && Math.random() < 0.32 && levelDef.pools.length > 0) {
      const pl = levelDef.pools[Math.floor(Math.random() * levelDef.pools.length)];
      const px = pl.x + 10 + Math.random() * Math.max(10, pl.w - 20);
      const col = pl.type === 'lava' ? '#fde047' : pl.type === 'water' ? '#bae6fd' : '#a3e635';
      particles.push({
        x: px,
        y: pl.y + 2,
        vx: (Math.random() - 0.5) * 18,
        vy: -28 - Math.random() * 44,
        life: 0.4 + Math.random() * 0.45,
        maxLife: 0.85,
        r: 1.8 + Math.random() * 2.4,
        color: col,
        gravity: pl.type === 'lava' ? -25 : 15,
      });
    }
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawBackground(ctx, theme, themeKey) {
    const W = 1280;
    const H = 720;

    // Gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle stone brick wall pattern
    ctx.strokeStyle = 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 1;
    const bw = 64;
    const bh = 36;
    for (let y = 0; y < H; y += bh) {
      const off = ((y / bh) % 2) * (bw / 2);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
      for (let x = -bw; x < W + bw; x += bw) {
        ctx.beginPath();
        ctx.moveTo(x + off, y);
        ctx.lineTo(x + off, y + bh);
        ctx.stroke();
      }
    }

    // Background arches & temple columns
    for (let i = 0; i < 4; i++) {
      const cx = 170 + i * 315;
      ctx.fillStyle = theme.archColor;
      ctx.beginPath();
      ctx.arc(cx, 250, 118, Math.PI, 0);
      ctx.lineTo(cx + 118, H);
      ctx.lineTo(cx - 118, H);
      ctx.closePath();
      ctx.fill();

      // Inner arch recess
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(cx, 260, 88, Math.PI, 0);
      ctx.lineTo(cx + 88, H);
      ctx.lineTo(cx - 88, H);
      ctx.closePath();
      ctx.fill();
    }

    // Tall carved pillars
    const pillarXs = [90, 395, 705, 1010, 1190];
    pillarXs.forEach((px) => {
      ctx.fillStyle = theme.pillar;
      ctx.fillRect(px - 22, 24, 44, H - 48);
      ctx.fillStyle = theme.pillarHi;
      ctx.fillRect(px - 18, 24, 8, H - 48);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px + 12, 24, 10, H - 48);
      // Pillar rings
      [190, 360, 520].forEach((ry) => {
        ctx.fillStyle = theme.pillarHi;
        ctx.fillRect(px - 26, ry, 52, 8);
      });
    });

    // Diagonal light shafts
    ctx.save();
    ctx.fillStyle = theme.rayColor;
    for (let i = 0; i < 4; i++) {
      const bx = 140 + i * 300 + Math.sin(time * 0.25 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 120, 0);
      ctx.lineTo(bx + 290, H);
      ctx.lineTo(bx + 110, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Theme-specific atmospheric details
    if (themeKey === 'forest') {
      // Hanging vines
      ctx.strokeStyle = 'rgba(52, 168, 78, 0.35)';
      ctx.lineWidth = 4;
      [110, 290, 520, 770, 960, 1140].forEach((vx, idx) => {
        const len = 70 + (idx % 3) * 45;
        const sway = Math.sin(time * 1.1 + idx) * 8;
        ctx.beginPath();
        ctx.moveTo(vx, 24);
        ctx.quadraticCurveTo(vx + sway, 24 + len * 0.5, vx + sway * 1.4, 24 + len);
        ctx.stroke();
      });
    } else if (themeKey === 'crystal') {
      // Giant glowing background crystal clusters
      const crystals = [
        { x: 240, y: 696, s: 1.1, col: 'rgba(192,132,252,0.18)' },
        { x: 640, y: 696, s: 1.4, col: 'rgba(244,114,182,0.16)' },
        { x: 1040, y: 696, s: 1.0, col: 'rgba(96,165,250,0.18)' },
      ];
      crystals.forEach((c) => {
        ctx.fillStyle = c.col;
        ctx.beginPath();
        ctx.moveTo(c.x - 28 * c.s, c.y);
        ctx.lineTo(c.x - 6 * c.s, c.y - 110 * c.s);
        ctx.lineTo(c.x + 26 * c.s, c.y);
        ctx.closePath();
        ctx.fill();
      });
    } else if (themeKey === 'ancient') {
      // Glowing temple wall braziers
      [250, 640, 1030].forEach((tx, idx) => {
        const ty = 345;
        const flick = 0.85 + Math.sin(time * 9 + idx * 2) * 0.15;
        const glow = ctx.createRadialGradient(tx, ty, 4, tx, ty, 78 * flick);
        glow.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
        glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(tx, ty, 78 * flick, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3b241d';
        ctx.fillRect(tx - 10, ty + 2, 20, 14);
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(tx, ty, 6 * flick, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (themeKey === 'light') {
      // Radiant sun medallion
      const g = ctx.createRadialGradient(640, 130, 12, 640, 130, 175);
      g.addColorStop(0, 'rgba(253, 224, 71, 0.25)');
      g.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(640, 130, 175, 0, Math.PI * 2);
      ctx.fill();
    } else if (themeKey === 'ice') {
      // Ceiling icicles
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      for (let x = 60; x < 1240; x += 95) {
        const h = 22 + ((x * 7) % 34);
        ctx.beginPath();
        ctx.moveTo(x - 10, 24);
        ctx.lineTo(x + 10, 24);
        ctx.lineTo(x, 24 + h);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Floating ambient motes / snow / embers
    ctx.fillStyle = theme.moteColor;
    for (let i = 0; i < ambientMotes.length; i++) {
      const m = ambientMotes[i];
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 2 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawConduits(ctx, state) {
    // Draw subtle glowing color-coded signal lines linking plates/levers to doors & elevators
    const findActivatorPos = (id) => {
      for (let i = 0; i < state.plates.length; i++) {
        const p = state.plates[i];
        if (p.id === id) return { x: p.x + p.w / 2, y: p.y + p.h / 2, on: p.pressed, color: p.color };
      }
      for (let i = 0; i < state.levers.length; i++) {
        const l = state.levers[i];
        if (l.id === id) return { x: l.x, y: l.y - 12, on: l.state, color: l.color };
      }
      return null;
    };

    const drawLink = (targetX, targetY, activators, color) => {
      activators.forEach((aid) => {
        const src = findActivatorPos(aid);
        if (!src) return;
        ctx.save();
        ctx.strokeStyle = src.color || color;
        ctx.globalAlpha = src.on ? 0.55 : 0.16;
        ctx.lineWidth = src.on ? 3 : 2;
        ctx.setLineDash([6, 8]);
        ctx.lineDashOffset = src.on ? -time * 42 : 0;
        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        const midY = (src.y + targetY) / 2;
        ctx.bezierCurveTo(src.x, midY, targetX, midY, targetX, targetY);
        ctx.stroke();
        ctx.restore();
      });
    };

    state.doors.forEach((d) => drawLink(d.baseX + d.w / 2, d.baseY + d.h / 2, d.activators, d.color));
    state.elevators.forEach((e) => drawLink(e.baseX + e.w / 2, e.baseY + e.h / 2, e.activators, e.color));
  }

  function drawSolids(ctx, solids, theme) {
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      // Drop shadow beneath floating ledges
      if (s.y > 0 && s.y + s.h < 720) {
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(s.x + 3, s.y + 6, s.w, s.h);
      }

      if (s.kind === 'ice') {
        const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
        grad.addColorStop(0, '#bae6fd');
        grad.addColorStop(0.28, '#38bdf8');
        grad.addColorStop(1, '#1d4ed8');
        ctx.fillStyle = grad;
        ctx.fillRect(s.x, s.y, s.w, s.h);

        // Crisp glistening top frost highlight
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(s.x, s.y, s.w, 5);
        // Diagonal ice shine streaks
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        for (let sx = s.x + 12; sx < s.x + s.w - 20; sx += 64) {
          ctx.beginPath();
          ctx.moveTo(sx, s.y);
          ctx.lineTo(sx + 16, s.y);
          ctx.lineTo(sx + 4, s.y + s.h);
          ctx.lineTo(sx - 10, s.y + s.h);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(224,242,254,0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
      } else {
        // Beveled stone block
        const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
        grad.addColorStop(0, theme.stoneHi);
        grad.addColorStop(0.22, theme.stone);
        grad.addColorStop(1, theme.stoneDark);
        ctx.fillStyle = grad;
        ctx.fillRect(s.x, s.y, s.w, s.h);

        // Stone seam lines
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1.5;
        for (let bx = s.x + 48; bx < s.x + s.w - 6; bx += 48) {
          ctx.beginPath();
          ctx.moveTo(bx, s.y + 2);
          ctx.lineTo(bx, s.y + s.h - 2);
          ctx.stroke();
        }

        // Moss / gold / crystal trim cap on top
        if (s.kind === 'moss' || (s.y > 24 && s.h <= 32)) {
          ctx.fillStyle = theme.moss;
          ctx.fillRect(s.x, s.y, s.w, 6);
          ctx.fillStyle = theme.mossHi;
          ctx.fillRect(s.x, s.y, s.w, 2.5);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(s.x, s.y, s.w, 3);
        }

        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
      }
    }
  }

  function drawPools(ctx, pools) {
    for (let i = 0; i < pools.length; i++) {
      const pl = pools[i];
      let glowCol, bodyTop, bodyBot, rimCol;
      if (pl.type === 'lava') {
        glowCol = 'rgba(249, 115, 22, 0.38)';
        bodyTop = '#fb923c';
        bodyBot = '#b91c1c';
        rimCol = '#fef08a';
      } else if (pl.type === 'water') {
        glowCol = 'rgba(56, 189, 248, 0.38)';
        bodyTop = '#38bdf8';
        bodyBot = '#1d4ed8';
        rimCol = '#e0f2fe';
      } else {
        glowCol = 'rgba(74, 222, 128, 0.38)';
        bodyTop = '#4ade80';
        bodyBot = '#15803d';
        rimCol = '#d9f99d';
      }

      // Outer upward glow
      const glowGrad = ctx.createLinearGradient(0, pl.y - 34, 0, pl.y + pl.h);
      glowGrad.addColorStop(0, 'rgba(0,0,0,0)');
      glowGrad.addColorStop(1, glowCol);
      ctx.fillStyle = glowGrad;
      ctx.fillRect(pl.x - 6, pl.y - 34, pl.w + 12, pl.h + 34);

      // Animated wave surface
      ctx.save();
      ctx.beginPath();
      const segs = Math.max(8, Math.floor(pl.w / 10));
      ctx.moveTo(pl.x, pl.y + pl.h);
      for (let s = 0; s <= segs; s++) {
        const fx = pl.x + (pl.w * s) / segs;
        const wave = Math.sin(time * 4.5 + s * 0.9 + i) * 2.4;
        ctx.lineTo(fx, pl.y + wave);
      }
      ctx.lineTo(pl.x + pl.w, pl.y + pl.h);
      ctx.closePath();

      const fillGrad = ctx.createLinearGradient(0, pl.y, 0, pl.y + pl.h);
      fillGrad.addColorStop(0, bodyTop);
      fillGrad.addColorStop(1, bodyBot);
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Bright specular wave rim
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const fx = pl.x + (pl.w * s) / segs;
        const wave = Math.sin(time * 4.5 + s * 0.9 + i) * 2.4;
        if (s === 0) ctx.moveTo(fx, pl.y + wave);
        else ctx.lineTo(fx, pl.y + wave);
      }
      ctx.stroke();

      // Metal basin end caps
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(pl.x - 5, pl.y - 1, 6, pl.h + 3);
      ctx.fillRect(pl.x + pl.w - 1, pl.y - 1, 6, pl.h + 3);
      ctx.restore();
    }
  }

  function drawPlates(ctx, plates) {
    for (let i = 0; i < plates.length; i++) {
      const p = plates[i];
      const pressOffset = p.depress * 6;
      // Glowing halo when pressed
      if (p.pressed) {
        const g = ctx.createRadialGradient(p.x + p.w / 2, p.y + 4, 4, p.x + p.w / 2, p.y + 4, 44);
        g.addColorStop(0, p.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x + p.w / 2, p.y + 4, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Base mount
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(p.x - 4, p.y + p.h - 4, p.w + 8, 6);
      // Colored button pad
      ctx.fillStyle = p.color;
      roundedRectPath(ctx, p.x, p.y + pressOffset, p.w, Math.max(4, p.h - pressOffset + 1), 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(p.x + 4, p.y + pressOffset + 1, p.w - 8, 2);
    }
  }

  function drawLevers(ctx, levers) {
    for (let i = 0; i < levers.length; i++) {
      const lv = levers[i];
      ctx.save();
      // Subtle glow
      if (lv.state) {
        const g = ctx.createRadialGradient(lv.x, lv.y - 20, 4, lv.x, lv.y - 20, 42);
        g.addColorStop(0, lv.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.38;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lv.x, lv.y - 20, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Lever arm
      const angleRad = lv.angle * 0.56;
      const tipX = lv.x + Math.sin(angleRad) * 30;
      const tipY = lv.y - 8 - Math.cos(angleRad) * 30;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lv.x, lv.y - 8);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Colored crystal knob
      ctx.fillStyle = lv.color;
      ctx.beginPath();
      ctx.arc(tipX, tipY, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(tipX - 2.5, tipY - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Base housing
      ctx.fillStyle = '#334155';
      roundedRectPath(ctx, lv.x - 16, lv.y - 10, 32, 10, 4);
      ctx.fill();
      ctx.fillStyle = lv.state ? lv.color : '#64748b';
      ctx.beginPath();
      ctx.arc(lv.x, lv.y - 5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawDoors(ctx, doors) {
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      // Rail track guide
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(d.baseX + d.w / 2, d.baseY);
      ctx.lineTo(d.baseX + d.w / 2, d.baseY + d.h);
      ctx.stroke();

      // Door body
      const grad = ctx.createLinearGradient(d.x, d.y, d.x + d.w, d.y);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(0.5, '#475569');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      roundedRectPath(ctx, d.x, d.y, d.w, d.h, 4);
      ctx.fill();

      // Colored lock stripe & crystal indicator
      ctx.fillStyle = d.color;
      ctx.fillRect(d.x + 4, d.y + 8, d.w - 8, 6);
      ctx.fillRect(d.x + 4, d.y + d.h - 14, d.w - 8, 6);

      // Center diamond lock (glows bright when open)
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      ctx.fillStyle = d.open ? '#ffffff' : d.color;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx, cy + 10);
      ctx.lineTo(cx - 8, cy);
      ctx.closePath();
      ctx.fill();

      // Badge indicating multi-switch lock (`require: 'all'`)
      if (d.require === 'all' && d.activators.length > 1) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx, d.baseY - 12, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(d.activators.length), cx, d.baseY - 12);
      }

      ctx.strokeStyle = d.color;
      ctx.lineWidth = 2;
      roundedRectPath(ctx, d.x, d.y, d.w, d.h, 4);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlatforms(ctx, list, isElevator) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      // Rail track showing full path
      ctx.save();
      ctx.strokeStyle = isElevator ? p.color : 'rgba(255,255,255,0.22)';
      ctx.globalAlpha = isElevator ? 0.35 : 0.35;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(p.baseX + p.w / 2, p.baseY + p.h / 2);
      ctx.lineTo(p.targetX + p.w / 2, p.targetY + p.h / 2);
      ctx.stroke();
      ctx.restore();

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(p.x + 2, p.y + 4, p.w, p.h);

      // Platform slab
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      grad.addColorStop(0, '#475569');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      roundedRectPath(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.fill();

      // Colored accent bar & glowing core
      ctx.fillStyle = p.color;
      roundedRectPath(ctx, p.x + 3, p.y + 3, p.w - 6, 5, 2.5);
      ctx.fill();

      // Corner rivets
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(p.x + 9, p.y + p.h - 6, 2.2, 0, Math.PI * 2);
      ctx.arc(p.x + p.w - 9, p.y + p.h - 6, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isElevator ? p.color : '#94a3b8';
      ctx.lineWidth = 1.8;
      roundedRectPath(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.stroke();
    }
  }

  function drawExits(ctx, exits, players) {
    ['fire', 'water'].forEach((role) => {
      const pos = exits[role];
      const active = players[role] && players[role].atExit;
      const w = 56;
      const h = 74;
      const x = pos.x - w / 2;
      const y = pos.y - h;
      const col = role === 'fire' ? '#f97316' : '#38bdf8';
      const glowCol = role === 'fire' ? 'rgba(249,115,22,' : 'rgba(56,189,248,';

      ctx.save();
      // Arch frame glow
      const g = ctx.createRadialGradient(pos.x, pos.y - h / 2, 10, pos.x, pos.y - h / 2, active ? 76 : 52);
      g.addColorStop(0, glowCol + (active ? '0.6)' : '0.25)'));
      g.addColorStop(1, glowCol + '0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - h / 2, active ? 76 : 52, 0, Math.PI * 2);
      ctx.fill();

      // Stone temple arch outline
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(pos.x, y + w / 2, w / 2 + 6, Math.PI, 0);
      ctx.lineTo(x + w + 6, pos.y);
      ctx.lineTo(x - 6, pos.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner portal doorway
      const innerGrad = ctx.createLinearGradient(0, y, 0, pos.y);
      if (active) {
        innerGrad.addColorStop(0, role === 'fire' ? '#fef08a' : '#e0f2fe');
        innerGrad.addColorStop(1, col);
      } else {
        innerGrad.addColorStop(0, '#0f172a');
        innerGrad.addColorStop(1, role === 'fire' ? '#431407' : '#082f49');
      }
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.arc(pos.x, y + w / 2 + 2, w / 2 - 2, Math.PI, 0);
      ctx.lineTo(x + w - 2, pos.y);
      ctx.lineTo(x + 2, pos.y);
      ctx.closePath();
      ctx.fill();

      // Elemental emblem above arch
      ctx.fillStyle = col;
      ctx.beginPath();
      if (role === 'fire') {
        // Stylized flame emblem
        ctx.moveTo(pos.x, y - 22);
        ctx.quadraticCurveTo(pos.x + 11, y - 10, pos.x + 8, y - 2);
        ctx.quadraticCurveTo(pos.x, y + 3, pos.x - 8, y - 2);
        ctx.quadraticCurveTo(pos.x - 11, y - 10, pos.x, y - 22);
      } else {
        // Stylized water droplet emblem
        ctx.moveTo(pos.x, y - 22);
        ctx.quadraticCurveTo(pos.x + 11, y - 6, pos.x + 7, y - 1);
        ctx.quadraticCurveTo(pos.x, y + 4, pos.x - 7, y - 1);
        ctx.quadraticCurveTo(pos.x - 11, y - 6, pos.x, y - 22);
      }
      ctx.fill();
      ctx.restore();
    });
  }

  function drawGems(ctx, gems) {
    for (let i = 0; i < gems.length; i++) {
      const g = gems[i];
      if (g.collected) continue;
      const bob = Math.sin(time * 3.8 + i * 1.1) * 5;
      const x = g.x;
      const y = g.y + bob;
      const isFire = g.type === 'fire';
      const main = isFire ? '#f97316' : '#38bdf8';
      const hi = isFire ? '#fef08a' : '#e0f2fe';
      const dark = isFire ? '#b91c1c' : '#1d4ed8';

      ctx.save();
      // Glow halo
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 26);
      glow.addColorStop(0, isFire ? 'rgba(251,146,60,0.45)' : 'rgba(56,189,248,0.45)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();

      // Faceted hexagonal gem
      ctx.beginPath();
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x + 11, y - 4);
      ctx.lineTo(x + 7, y + 12);
      ctx.lineTo(x - 7, y + 12);
      ctx.lineTo(x - 11, y - 4);
      ctx.closePath();

      const grad = ctx.createLinearGradient(x - 10, y - 12, x + 10, y + 12);
      grad.addColorStop(0, hi);
      grad.addColorStop(0.45, main);
      grad.addColorStop(1, dark);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Specular glint
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x + 5, y - 4);
      ctx.lineTo(x, y - 1);
      ctx.lineTo(x - 5, y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFans(ctx, fans) {
    if (!fans) return;
    for (let i = 0; i < fans.length; i++) {
      const f = fans[i];
      ctx.save();
      if (f.active) {
        // Translucent rising air column
        const grad = ctx.createLinearGradient(0, f.y + f.h, 0, f.y);
        grad.addColorStop(0, 'rgba(255,255,255,0.22)');
        grad.addColorStop(0.65, 'rgba(255,255,255,0.08)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(f.x, f.y, f.w, f.h);

        // Animated swirling wind streaks
        ctx.strokeStyle = f.color || '#e2e8f0';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (let s = 0; s < 5; s++) {
          const sx = f.x + 10 + (s / 4) * (f.w - 20);
          const phase = ((time * 2.4 + s * 0.27 + i * 0.4) % 1);
          const sy = f.y + f.h - phase * f.h;
          const len = 18 + Math.sin(phase * Math.PI) * 20;
          ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.55;
          ctx.beginPath();
          ctx.moveTo(sx + Math.sin(time * 8 + s) * 3, sy);
          ctx.lineTo(sx - Math.sin(time * 8 + s) * 3, Math.max(f.y, sy - len));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Fan housing at the bottom
      const by = f.y + f.h - 10;
      ctx.fillStyle = '#1e293b';
      roundedRectPath(ctx, f.x - 4, by, f.w + 8, 12, 4);
      ctx.fill();
      ctx.strokeStyle = f.active ? (f.color || '#38bdf8') : '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Spinning blade ticks
      const cx = f.x + f.w / 2;
      const spin = f.active ? Math.sin(time * 28) * (f.w * 0.36) : f.w * 0.3;
      ctx.strokeStyle = f.active ? '#f8fafc' : '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - spin, by + 5);
      ctx.lineTo(cx + spin, by + 5);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBoxes(ctx, boxes) {
    if (!boxes) return;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      ctx.save();
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(b.x + 3, b.y + 5, b.w, b.h);

      // Carved stone/wood pushable crate body
      const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      grad.addColorStop(0, '#94a3b8');
      grad.addColorStop(0.5, '#64748b');
      grad.addColorStop(1, '#334155');
      ctx.fillStyle = grad;
      roundedRectPath(ctx, b.x, b.y, b.w, b.h, 5);
      ctx.fill();

      // Inner recessed face + cross brace
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x + 6, b.y + 6);
      ctx.lineTo(b.x + b.w - 6, b.y + b.h - 6);
      ctx.moveTo(b.x + b.w - 6, b.y + 6);
      ctx.lineTo(b.x + 6, b.y + b.h - 6);
      ctx.stroke();

      // Outer border & rivets
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      roundedRectPath(ctx, b.x, b.y, b.w, b.h, 5);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      [[5, 5], [b.w - 5, 5], [5, b.h - 5], [b.w - 5, b.h - 5]].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(b.x + rx, b.y + ry, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
  }

  function drawCharacter(ctx, p, label) {
    if (!p.alive) return;
    const isFire = p.role === 'fire';
    const cx = p.x + p.w / 2;
    const footY = p.y + p.h;
    const t = p.animTime;

    ctx.save();
    // Subtle elemental aura glow
    const aura = ctx.createRadialGradient(cx, footY - 24, 4, cx, footY - 24, 38);
    aura.addColorStop(0, isFire ? 'rgba(251,146,60,0.32)' : 'rgba(56,189,248,0.32)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, footY - 24, 38, 0, Math.PI * 2);
    ctx.fill();

    // Transform around feet for squash & stretch + facing flip (scaled proportionally to 38px hitbox!)
    ctx.translate(cx, footY);
    ctx.scale(p.squashX * p.facing * 0.86, p.squashY * 0.84);

    // Subtle idle bob / run bounce
    let bob = 0;
    let legSwing = 0;
    let armSwing = 0;
    if (p.anim === 'run') {
      bob = Math.abs(Math.sin(t * 14)) * -3.5;
      legSwing = Math.sin(t * 14) * 8;
      armSwing = -Math.sin(t * 14) * 7;
    } else if (p.anim === 'idle') {
      bob = Math.sin(t * 3.5) * 1.4;
    } else if (p.anim === 'jump') {
      legSwing = -5;
      armSwing = -10;
    } else if (p.anim === 'fall') {
      legSwing = 5;
      armSwing = 8;
    } else if (p.anim === 'win') {
      bob = Math.abs(Math.sin(t * 7)) * -5;
      armSwing = -14;
    }

    const bodyCol = isFire ? '#f97316' : '#0ea5e9';
    const bodyDark = isFire ? '#c2410c' : '#0369a1';
    const hiCol = isFire ? '#fef08a' : '#bae6fd';

    // Back leg
    ctx.strokeStyle = bodyDark;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -15 + bob);
    ctx.lineTo(-4 - legSwing, -3);
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(3, -15 + bob);
    ctx.lineTo(4 + legSwing, -3);
    ctx.stroke();

    // Back arm
    ctx.lineWidth = 5;
    ctx.strokeStyle = bodyDark;
    ctx.beginPath();
    ctx.moveTo(-6, -24 + bob);
    ctx.lineTo(-12 - armSwing * 0.6, -15 + bob + armSwing * 0.5);
    ctx.stroke();

    // Torso
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -21 + bob, 9.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front arm
    ctx.strokeStyle = bodyCol;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(6, -24 + bob);
    ctx.lineTo(12 + armSwing * 0.6, -15 + bob - armSwing * 0.5);
    ctx.stroke();

    // Head base
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -34 + bob, 11.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dynamic elemental hair/crown (Flickering flame vs. flowing water crest)
    const flick = Math.sin(time * 13 + (isFire ? 0 : 2)) * 3;
    ctx.fillStyle = hiCol;
    ctx.beginPath();
    if (isFire) {
      ctx.moveTo(-10, -36 + bob);
      ctx.quadraticCurveTo(-13, -52 + bob, -4, -55 + bob + flick);
      ctx.quadraticCurveTo(0, -49 + bob, 4, -58 + bob - flick * 0.8);
      ctx.quadraticCurveTo(10, -50 + bob, 10, -36 + bob);
      ctx.closePath();
      const fg = ctx.createLinearGradient(0, -58 + bob, 0, -36 + bob);
      fg.addColorStop(0, '#fef08a');
      fg.addColorStop(0.55, '#fb923c');
      fg.addColorStop(1, '#ea580c');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      ctx.moveTo(-11, -34 + bob);
      ctx.quadraticCurveTo(-16, -42 + bob, -9, -49 + bob + flick * 0.5);
      ctx.quadraticCurveTo(-1, -55 + bob - flick * 0.4, 7, -46 + bob);
      ctx.quadraticCurveTo(12, -40 + bob, 11, -34 + bob);
      ctx.closePath();
      const wg = ctx.createLinearGradient(0, -54 + bob, 0, -34 + bob);
      wg.addColorStop(0, '#e0f2fe');
      wg.addColorStop(0.55, '#38bdf8');
      wg.addColorStop(1, '#0284c7');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = '#075985';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Expressive cartoon eyes (with occasional blink!)
    const blinking = Math.sin(time * 1.4 + (isFire ? 0.5 : 2.1)) > 0.97;
    if (blinking) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -34 + bob);
      ctx.lineTo(-1, -34 + bob);
      ctx.moveTo(3, -34 + bob);
      ctx.lineTo(7, -34 + bob);
      ctx.stroke();
    } else {
      // Whites
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-2.5, -34 + bob, 3.2, 4.1, 0, 0, Math.PI * 2);
      ctx.ellipse(5.2, -34 + bob, 3.2, 4.1, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pupils
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-1.4, -33.6 + bob, 1.8, 0, Math.PI * 2);
      ctx.arc(6.3, -33.6 + bob, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Soft contact shadow directly under hero feet
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, footY + 1, p.onGround ? 14 : 9, p.onGround ? 4 : 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle role tag above head in multiplayer so players always spot themselves instantly
    if (label) {
      ctx.save();
      const isYou = label === 'YOU';
      if (isYou) {
        ctx.strokeStyle = isFire ? 'rgba(251,146,60,0.65)' : 'rgba(56,189,248,0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, footY + 1, 18, 5.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isYou ? 'rgba(15, 23, 42, 0.9)' : 'rgba(15, 23, 42, 0.68)';
      const tw = ctx.measureText(label).width + 12;
      roundedRectPath(ctx, cx - tw / 2, footY - 68, tw, 17, 6);
      ctx.fill();
      if (isYou) {
        ctx.strokeStyle = isFire ? '#fb923c' : '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.fillStyle = isFire ? '#fdba74' : '#7dd3fc';
      ctx.fillText(label, cx, footY - 56);
      ctx.restore();
    }
  }

  function drawParticles(ctx) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function render(ctx, levelDef, state, opts) {
    if (!ctx || !levelDef || !state) return;
    const theme = THEMES[levelDef.theme] || THEMES.forest;
    const o = opts || {};

    ctx.save();
    if (shakeTime > 0 && shakeMag > 0) {
      const dx = (Math.random() - 0.5) * shakeMag * 2;
      const dy = (Math.random() - 0.5) * shakeMag * 2;
      ctx.translate(dx, dy);
    }

    drawBackground(ctx, theme, levelDef.theme);
    drawConduits(ctx, state);
    drawExits(ctx, levelDef.exits, state.players);
    drawSolids(ctx, levelDef.solids, theme);
    drawPools(ctx, levelDef.pools);
    drawFans(ctx, state.fans);
    drawPlatforms(ctx, state.movingPlatforms, false);
    drawPlatforms(ctx, state.elevators, true);
    drawPlates(ctx, state.plates);
    drawLevers(ctx, state.levers);
    drawDoors(ctx, state.doors);
    drawBoxes(ctx, state.boxes);
    drawGems(ctx, state.gems);

    const fireLabel = o.labels ? o.labels.fire : '';
    const waterLabel = o.labels ? o.labels.water : '';
    drawCharacter(ctx, state.players.water, waterLabel);
    drawCharacter(ctx, state.players.fire, fireLabel);

    drawParticles(ctx);
    ctx.restore();
  }

  global.FBWG = global.FBWG || {};
  global.FBWG.Renderer = {
    THEMES,
    updateEffects,
    emitTrailForState,
    emitEventFX,
    clearParticles,
    render,
  };
})(window);
