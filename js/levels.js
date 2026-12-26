/* ============================================================================
 * levels.js — 5 handcrafted temple levels faithfully capturing the iconic
 * zig-zag cooperative architecture of classic Fireboy & Watergirl:
 *   1. Forest Temple  — Classic S-curve zig-zag with central pools, pushable
 *                       stone crate, paired button elevator & twin top exits!
 *   2. Light Temple   — Symmetrical radiant hall with sun levers & updraft shaft
 *   3. Ice Temple     — Authentic ice physics (Fireboy slides, Watergirl grips)
 *   4. Crystal Temple — Split start, crystal updrafts & dual-switch crystal gate
 *   5. Ancient Temple — Grand finale combining every mechanic
 *
 * Virtual world: 1280 x 720
 * Physics limits: max jump apex ~= 128px, comfortable step <= 96px, flat gap <= 165px
 * ============================================================================ */
(function (global) {
  'use strict';

  const WORLD_W = 1280;
  const WORLD_H = 720;

  function outerWalls(kind) {
    const t = 24;
    return [
      { x: 0, y: 0, w: WORLD_W, h: t, kind },
      { x: 0, y: WORLD_H - t, w: WORLD_W, h: t, kind },
      { x: 0, y: t, w: t, h: WORLD_H - 2 * t, kind },
      { x: WORLD_W - t, y: t, w: t, h: WORLD_H - 2 * t, kind },
    ];
  }

  function pool(x, floorY, w, type) {
    // Classic Fireboy & Watergirl proportion: pools are compact & generously jumpable (<=82px)
    const fairW = Math.min(w, 82);
    const shiftX = Math.round((w - fairW) / 2);
    return { x: x + shiftX, y: floorY - 2, w: fairW, h: 15, type };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 1: FOREST TEMPLE (Classic iconic zig-zag temple layout!)
  // Bottom row: Fireboy & Watergirl start left, cross Lava then Water pools,
  //             climb right-side stepped alcove over the Green Toxic pit.
  // Middle row: Run right-to-left using a Lever & Pressure-Plate Elevator,
  //             collecting gems on elemental lanes.
  // Upper row:  Push the classic Stone Crate down onto the button / ledge to
  //             unlock the final ascent to the twin Exit Doors at the top!
  // ---------------------------------------------------------------------------
  const level1 = {
    id: 0,
    name: 'Forest Temple',
    subtitle: 'Classic Zig-Zag, Pools, Levers & Pushable Crate',
    theme: 'forest',
    parTime: 52,
    spawn: {
      fire: { x: 86, y: 696 },
      water: { x: 86, y: 562 }, // Classic stacked left spawn chamber!
    },
    solids: [
      ...outerWalls('stone'),

      // Left lower divider ledge separating Fireboy (bottom) and Watergirl (above)
      { x: 24, y: 562, w: 320, h: 26, kind: 'moss' },

      // Bottom floor raised right-side step-up (696 -> 628 -> 558)
      { x: 1096, y: 628, w: 160, h: 24, kind: 'stone' },
      // Classic green toxic basin sits on the 2nd tier right side
      { x: 420, y: 558, w: 690, h: 26, kind: 'moss' },

      // Middle corridor (Tier 3, y=428) — runs right to left
      { x: 24, y: 428, w: 940, h: 26, kind: 'moss' },
      // Right step up from Tier 2 to Tier 3 (558 -> 492 -> 428)
      { x: 1126, y: 492, w: 130, h: 24, kind: 'stone' },
      // Raised center bridge step on Tier 3 (classic bump!)
      { x: 520, y: 392, w: 130, h: 36, kind: 'stone' },

      // Upper gallery (Tier 4, y=288) — left-to-right with classic pushable crate!
      { x: 180, y: 288, w: 1076, h: 26, kind: 'moss' },
      // Left step up from Tier 3 to Tier 4 (428 -> 358 -> 288)
      { x: 24, y: 358, w: 116, h: 24, kind: 'stone' },
      // Classic gate pillar above door on Tier 4
      { x: 740, y: 170, w: 30, h: 46, kind: 'pillar' },

      // Top Exit Sanctum (y=148) — twin doors on the right-side upper terrace!
      { x: 740, y: 148, w: 516, h: 20, kind: 'moss' },
      // Classic push-crate drop ledge raised higher so lava pool below has wide-open headroom!
      { x: 24, y: 152, w: 340, h: 20, kind: 'moss' },
      // Stepping bridge between top-left crate terrace and top-right exit doors
      { x: 510, y: 162, w: 150, h: 20, kind: 'stone' },
    ],
    pools: [
      // Classic side-by-side Lava & Water pools on the bottom floor!
      pool(420, 696, 140, 'lava'),
      pool(700, 696, 140, 'water'),
      // Classic Green Toxic pool right above them on Tier 2!
      pool(640, 558, 130, 'toxic'),
      // Upper elemental lanes
      pool(290, 428, 120, 'water'),
      pool(760, 428, 120, 'lava'),
      pool(360, 288, 120, 'lava'),
      pool(920, 288, 120, 'water'),
    ],
    plates: [
      // Yellow/Amber paired pressure plates on Tier 3 & Tier 4 (hold the classic lift/door)
      { id: 'l1_plateDoorL', x: 556, y: 278, w: 58, h: 10, color: '#f59e0b' },
      { id: 'l1_plateDoorR', x: 840, y: 278, w: 58, h: 10, color: '#f59e0b' },
      // Purple elevator plate pair on Tier 2 & Tier 3
      { id: 'l1_plateLift', x: 250, y: 418, w: 58, h: 10, color: '#a855f7' },
      { id: 'l1_plateLift2', x: 1126, y: 278, w: 58, h: 10, color: '#a855f7' },
    ],
    levers: [
      // Iconic golden lever near the bottom-left start that activates the yellow gate/bridge
      { id: 'l1_levYellow', x: 300, y: 562, color: '#fbbf24', state: false },
    ],
    doors: [
      {
        id: 'l1_doorAmber',
        x: 742,
        y: 216,
        w: 26,
        h: 72,
        color: '#f59e0b',
        openOffset: { x: 0, y: -68 },
        activators: ['l1_plateDoorL', 'l1_plateDoorR'],
        require: 'any',
        speed: 195,
      },
    ],
    elevators: [
      // Iconic left-side purple elevator (Tier 3 -> Top Crate Terrace!)
      {
        id: 'l1_elevPurple',
        x: 984,
        y: 428,
        w: 118,
        h: 22,
        targetX: 984,
        targetY: 288,
        speed: 135,
        color: '#a855f7',
        activators: ['l1_plateLift', 'l1_plateLift2'],
        require: 'any',
      },
      // Golden lever elevator on the left side linking Tier 4 -> Top Left Terrace
      {
        id: 'l1_elevYellow',
        x: 60,
        y: 288,
        w: 106,
        h: 22,
        targetX: 60,
        targetY: 152,
        speed: 130,
        color: '#fbbf24',
        activators: ['l1_levYellow'],
        require: 'any',
      },
    ],
    movingPlatforms: [],
    boxes: [
      // Classic Forest Temple pushable stone crate! Push onto l1_plateDoorL or ride down.
      { id: 'l1_box1', x: 250, y: 116, w: 36, h: 36 },
      { id: 'l1_box2', x: 640, y: 252, w: 36, h: 36 },
    ],
    fans: [],
    gems: [
      { id: 'l1_f1', x: 490, y: 650, type: 'fire' },
      { id: 'l1_w1', x: 770, y: 650, type: 'water' },
      { id: 'l1_w2', x: 350, y: 382, type: 'water' },
      { id: 'l1_f2', x: 820, y: 382, type: 'fire' },
      { id: 'l1_f3', x: 420, y: 242, type: 'fire' },
      { id: 'l1_w3', x: 980, y: 242, type: 'water' },
      { id: 'l1_f4', x: 585, y: 118, type: 'fire' },
      { id: 'l1_w4', x: 180, y: 108, type: 'water' },
    ],
    exits: {
      fire: { x: 1020, y: 148 },
      water: { x: 1136, y: 148 },
    },
  };

  // ---------------------------------------------------------------------------
  // LEVEL 2: LIGHT TEMPLE
  // Features: Sun levers, radiant elevators, sunlit updraft fan & crate!
  // ---------------------------------------------------------------------------
  const level2 = {
    id: 1,
    name: 'Light Temple',
    subtitle: 'Sun Levers, Radiant Elevators & Updrafts',
    theme: 'light',
    parTime: 58,
    spawn: {
      fire: { x: 84, y: 696 },
      water: { x: 146, y: 696 },
    },
    solids: [
      ...outerWalls('stone'),

      { x: 470, y: 562, w: 32, h: 62, kind: 'pillar' },
      { x: 24, y: 546, w: 478, h: 20, kind: 'stone' },
      { x: 560, y: 546, w: 490, h: 20, kind: 'stone' },
      { x: 1126, y: 622, w: 130, h: 20, kind: 'stone' },
      { x: 1050, y: 546, w: 96, h: 20, kind: 'stone' },

      { x: 170, y: 408, w: 930, h: 20, kind: 'stone' },
      { x: 1130, y: 480, w: 126, h: 20, kind: 'stone' },
      { x: 642, y: 288, w: 32, h: 48, kind: 'pillar' },

      { x: 24, y: 268, w: 450, h: 20, kind: 'stone' },
      { x: 540, y: 268, w: 600, h: 20, kind: 'stone' },
      { x: 24, y: 338, w: 110, h: 20, kind: 'stone' },

      { x: 760, y: 140, w: 496, h: 20, kind: 'stone' },
      { x: 24, y: 182, w: 230, h: 20, kind: 'stone' },
      { x: 580, y: 206, w: 110, h: 18, kind: 'stone' },
    ],
    pools: [
      pool(260, 696, 120, 'water'),
      pool(680, 696, 130, 'lava'),
      pool(890, 696, 110, 'toxic'),
      pool(230, 546, 120, 'lava'),
      pool(730, 546, 120, 'water'),
      pool(360, 408, 120, 'toxic'),
      pool(820, 408, 120, 'lava'),
      pool(780, 268, 120, 'water'),
    ],
    plates: [
      { id: 'l2_plateG', x: 1000, y: 258, w: 62, h: 10, color: '#38bdf8' },
      { id: 'l2_plateG2', x: 1180, y: 130, w: 62, h: 10, color: '#38bdf8' },
    ],
    levers: [
      { id: 'l2_lev1', x: 420, y: 696, color: '#fbbf24', state: false },
      { id: 'l2_lev2', x: 186, y: 546, color: '#c084fc', state: false },
      { id: 'l2_lev3', x: 1030, y: 408, color: '#34d399', state: false },
    ],
    doors: [
      {
        id: 'l2_door1',
        x: 472,
        y: 624,
        w: 28,
        h: 72,
        color: '#fbbf24',
        openOffset: { x: 0, y: -68 },
        activators: ['l2_lev1'],
        require: 'any',
        speed: 195,
      },
      {
        id: 'l2_door2',
        x: 644,
        y: 336,
        w: 28,
        h: 72,
        color: '#c084fc',
        openOffset: { x: 0, y: -68 },
        activators: ['l2_lev2'],
        require: 'any',
        speed: 195,
      },
    ],
    elevators: [
      {
        id: 'l2_elev1',
        x: 56,
        y: 546,
        w: 96,
        h: 20,
        targetX: 56,
        targetY: 408,
        speed: 135,
        color: '#34d399',
        activators: ['l2_lev3'],
        require: 'any',
      },
      {
        id: 'l2_elev2',
        x: 1146,
        y: 268,
        w: 96,
        h: 20,
        targetX: 1146,
        targetY: 140,
        speed: 135,
        color: '#38bdf8',
        activators: ['l2_plateG', 'l2_plateG2'],
        require: 'any',
      },
    ],
    movingPlatforms: [],
    boxes: [
      { id: 'l2_box1', x: 930, y: 232, w: 36, h: 36 },
    ],
    fans: [
      // Wide-open sunlit updraft from the y=480 right ledge straight up to Tier 4 (y=268)!
      { id: 'l2_fan1', x: 1166, y: 268, w: 68, h: 212, force: 1960, maxLift: -290, color: '#fde047' },
    ],
    gems: [
      { id: 'l2_w1', x: 320, y: 652, type: 'water' },
      { id: 'l2_f1', x: 745, y: 652, type: 'fire' },
      { id: 'l2_f2', x: 290, y: 502, type: 'fire' },
      { id: 'l2_w2', x: 790, y: 502, type: 'water' },
      { id: 'l2_f3', x: 880, y: 364, type: 'fire' },
      { id: 'l2_w3', x: 100, y: 140, type: 'water' },
      { id: 'l2_f4', x: 190, y: 140, type: 'fire' },
      { id: 'l2_w4', x: 840, y: 224, type: 'water' },
    ],
    exits: {
      fire: { x: 880, y: 140 },
      water: { x: 990, y: 140 },
    },
  };

  // ---------------------------------------------------------------------------
  // LEVEL 3: ICE TEMPLE
  // Authentic Ice Temple feel: Fireboy slides fast, Watergirl grips tightly!
  // ---------------------------------------------------------------------------
  const level3 = {
    id: 2,
    name: 'Ice Temple',
    subtitle: 'Frozen Traction, Moving Ferries & Frost Fan',
    theme: 'ice',
    parTime: 64,
    spawn: {
      fire: { x: 78, y: 696 },
      water: { x: 138, y: 696 },
    },
    solids: [
      ...outerWalls('ice'),
      { x: 24, y: 696, w: 1232, h: 24, kind: 'ice' },

      { x: 24, y: 556, w: 340, h: 26, kind: 'ice' },
      { x: 640, y: 556, w: 410, h: 26, kind: 'ice' },
      { x: 1126, y: 626, w: 130, h: 24, kind: 'ice' },
      { x: 1060, y: 556, w: 120, h: 26, kind: 'ice' },

      { x: 24, y: 404, w: 130, h: 26, kind: 'ice' },
      { x: 24, y: 480, w: 110, h: 24, kind: 'ice' },
      { x: 210, y: 404, w: 800, h: 26, kind: 'ice' },
      { x: 540, y: 290, w: 32, h: 42, kind: 'pillar' },

      { x: 24, y: 252, w: 430, h: 26, kind: 'ice' },
      { x: 840, y: 252, w: 416, h: 26, kind: 'ice' },

      { x: 430, y: 152, w: 420, h: 26, kind: 'ice' },
      { x: 310, y: 196, w: 90, h: 20, kind: 'ice' },
      { x: 880, y: 196, w: 90, h: 20, kind: 'ice' },
    ],
    pools: [
      pool(310, 696, 120, 'water'),
      pool(570, 696, 120, 'toxic'),
      pool(830, 696, 120, 'lava'),
      pool(740, 556, 120, 'water'),
      pool(350, 404, 120, 'lava'),
      pool(730, 404, 120, 'toxic'),
      pool(190, 252, 110, 'water'),
      pool(1046, 252, 110, 'lava'),
    ],
    plates: [
      { id: 'l3_plateA', x: 258, y: 394, w: 58, h: 10, color: '#06b6d4' },
      { id: 'l3_plateA2', x: 642, y: 394, w: 58, h: 10, color: '#06b6d4' },
    ],
    levers: [
      { id: 'l3_lev1', x: 120, y: 556, color: '#f97316', state: false },
    ],
    doors: [
      {
        id: 'l3_doorA',
        x: 542,
        y: 332,
        w: 28,
        h: 72,
        color: '#06b6d4',
        openOffset: { x: 0, y: -68 },
        activators: ['l3_plateA', 'l3_plateA2'],
        require: 'any',
        speed: 195,
      },
    ],
    elevators: [
      {
        id: 'l3_elev1',
        x: 1126,
        y: 404,
        w: 104,
        h: 22,
        targetX: 1126,
        targetY: 252,
        speed: 130,
        color: '#f97316',
        activators: ['l3_lev1'],
        require: 'any',
      },
    ],
    movingPlatforms: [
      {
        id: 'l3_mp1',
        x: 386,
        y: 556,
        w: 112,
        h: 22,
        targetX: 506,
        targetY: 556,
        speed: 95,
        waitTime: 0.4,
        color: '#7dd3fc',
      },
      {
        id: 'l3_mp2',
        x: 1020,
        y: 404,
        w: 88,
        h: 20,
        targetX: 1020,
        targetY: 290,
        speed: 88,
        waitTime: 0.5,
        color: '#7dd3fc',
      },
      {
        id: 'l3_mp3',
        x: 472,
        y: 252,
        w: 112,
        h: 22,
        targetX: 708,
        targetY: 252,
        speed: 108,
        waitTime: 0.35,
        color: '#bae6fd',
      },
    ],
    boxes: [
      { id: 'l3_box1', x: 486, y: 368, w: 36, h: 36 },
    ],
    fans: [
      // Wide-open frost updraft shaft right between the ledge (x<=154) and Tier 3 (x>=210)!
      { id: 'l3_fan1', x: 156, y: 404, w: 52, h: 152, force: 1920, maxLift: -270, color: '#7dd3fc' },
    ],
    gems: [
      { id: 'l3_w1', x: 370, y: 652, type: 'water' },
      { id: 'l3_f1', x: 890, y: 652, type: 'fire' },
      { id: 'l3_w2', x: 800, y: 512, type: 'water' },
      { id: 'l3_f2', x: 410, y: 360, type: 'fire' },
      { id: 'l3_w3', x: 245, y: 208, type: 'water' },
      { id: 'l3_f3', x: 1101, y: 208, type: 'fire' },
      { id: 'l3_w4', x: 640, y: 196, type: 'water' },
      { id: 'l3_f4', x: 504, y: 498, type: 'fire' },
    ],
    exits: {
      fire: { x: 575, y: 152 },
      water: { x: 705, y: 152 },
    },
  };

  // ---------------------------------------------------------------------------
  // LEVEL 4: CRYSTAL TEMPLE
  // Split start, twin crystal updrafts & dual-lock crystal gate!
  // ---------------------------------------------------------------------------
  const level4 = {
    id: 3,
    name: 'Crystal Temple',
    subtitle: 'Crystal Updrafts & Dual-Switch Locks',
    theme: 'crystal',
    parTime: 74,
    spawn: {
      fire: { x: 86, y: 696 },
      water: { x: 1194, y: 696 },
    },
    solids: [
      ...outerWalls('stone'),

      { x: 620, y: 560, w: 40, h: 136, kind: 'pillar' },
      { x: 24, y: 560, w: 420, h: 28, kind: 'stone' },
      { x: 836, y: 560, w: 420, h: 28, kind: 'stone' },
      { x: 486, y: 628, w: 104, h: 22, kind: 'stone' },
      { x: 690, y: 628, w: 104, h: 22, kind: 'stone' },

      { x: 170, y: 414, w: 940, h: 28, kind: 'stone' },
      { x: 24, y: 486, w: 120, h: 24, kind: 'stone' },
      { x: 1136, y: 486, w: 120, h: 24, kind: 'stone' },
      { x: 624, y: 294, w: 32, h: 48, kind: 'pillar' },

      { x: 24, y: 266, w: 310, h: 26, kind: 'stone' },
      { x: 450, y: 266, w: 380, h: 26, kind: 'stone' },
      { x: 946, y: 266, w: 310, h: 26, kind: 'stone' },

      { x: 440, y: 136, w: 400, h: 20, kind: 'stone' },
      { x: 310, y: 198, w: 96, h: 18, kind: 'stone' },
      { x: 874, y: 198, w: 96, h: 18, kind: 'stone' },
    ],
    pools: [
      pool(230, 696, 130, 'lava'),
      pool(920, 696, 130, 'water'),
      pool(180, 560, 120, 'water'),
      pool(980, 560, 120, 'lava'),
      pool(360, 414, 120, 'toxic'),
      pool(800, 414, 120, 'toxic'),
      pool(580, 266, 120, 'toxic'),
    ],
    plates: [
      { id: 'l4_plateE', x: 100, y: 256, w: 60, h: 10, color: '#a855f7' },
      { id: 'l4_plateE2', x: 1120, y: 256, w: 60, h: 10, color: '#a855f7' },
    ],
    levers: [
      { id: 'l4_levL', x: 380, y: 560, color: '#ec4899', state: false },
      { id: 'l4_levR', x: 900, y: 560, color: '#ec4899', state: false },
    ],
    doors: [
      {
        id: 'l4_doorCrystal',
        x: 626,
        y: 342,
        w: 28,
        h: 72,
        color: '#ec4899',
        openOffset: { x: 0, y: -68 },
        activators: ['l4_levL', 'l4_levR'],
        require: 'all',
        speed: 195,
      },
    ],
    elevators: [
      {
        id: 'l4_elevL',
        x: 344,
        y: 414,
        w: 96,
        h: 20,
        targetX: 344,
        targetY: 266,
        speed: 125,
        color: '#a855f7',
        activators: ['l4_plateE', 'l4_plateE2'],
        require: 'any',
      },
      {
        id: 'l4_elevR',
        x: 840,
        y: 414,
        w: 96,
        h: 20,
        targetX: 840,
        targetY: 266,
        speed: 125,
        color: '#a855f7',
        activators: ['l4_plateE', 'l4_plateE2'],
        require: 'any',
      },
    ],
    movingPlatforms: [
      {
        id: 'l4_mpL',
        x: 56,
        y: 414,
        w: 98,
        h: 20,
        targetX: 56,
        targetY: 266,
        speed: 86,
        waitTime: 0.6,
        color: '#d8b4fe',
      },
      {
        id: 'l4_mpR',
        x: 1126,
        y: 414,
        w: 98,
        h: 20,
        targetX: 1126,
        targetY: 266,
        speed: 86,
        waitTime: 0.6,
        color: '#d8b4fe',
      },
    ],
    boxes: [],
    fans: [
      // Twin unobstructed crystal updrafts lifting players toward the Tier 4 sky decks!
      { id: 'l4_fanL', x: 340, y: 266, w: 72, h: 148, force: 1950, maxLift: -280, color: '#e879f9' },
      { id: 'l4_fanR', x: 868, y: 266, w: 72, h: 148, force: 1950, maxLift: -280, color: '#e879f9' },
    ],
    gems: [
      { id: 'l4_f1', x: 295, y: 652, type: 'fire' },
      { id: 'l4_w1', x: 985, y: 652, type: 'water' },
      { id: 'l4_w2', x: 240, y: 516, type: 'water' },
      { id: 'l4_f2', x: 1040, y: 516, type: 'fire' },
      { id: 'l4_f3', x: 420, y: 368, type: 'fire' },
      { id: 'l4_w3', x: 860, y: 368, type: 'water' },
      { id: 'l4_f4', x: 640, y: 210, type: 'fire' },
      { id: 'l4_w4', x: 230, y: 218, type: 'water' },
    ],
    exits: {
      fire: { x: 565, y: 136 },
      water: { x: 715, y: 136 },
    },
  };

  // ---------------------------------------------------------------------------
  // LEVEL 5: ANCIENT TEMPLE
  // Grand finale combining every mechanic!
  // ---------------------------------------------------------------------------
  const level5 = {
    id: 4,
    name: 'Ancient Temple',
    subtitle: 'The Twin Sanctum Finale',
    theme: 'ancient',
    parTime: 86,
    spawn: {
      fire: { x: 74, y: 696 },
      water: { x: 132, y: 696 },
    },
    solids: [
      ...outerWalls('stone'),

      { x: 24, y: 560, w: 320, h: 26, kind: 'stone' },
      { x: 410, y: 560, w: 460, h: 26, kind: 'ice' },
      { x: 940, y: 560, w: 180, h: 26, kind: 'stone' },
      { x: 1126, y: 628, w: 130, h: 24, kind: 'stone' },
      { x: 1090, y: 560, w: 80, h: 26, kind: 'stone' },

      { x: 150, y: 414, w: 980, h: 26, kind: 'stone' },
      { x: 24, y: 486, w: 100, h: 24, kind: 'stone' },
      { x: 470, y: 292, w: 30, h: 50, kind: 'pillar' },
      { x: 780, y: 292, w: 30, h: 50, kind: 'pillar' },

      { x: 24, y: 268, w: 360, h: 26, kind: 'stone' },
      { x: 896, y: 268, w: 360, h: 26, kind: 'stone' },
      { x: 580, y: 292, w: 120, h: 22, kind: 'stone' },

      { x: 410, y: 154, w: 460, h: 28, kind: 'stone' },
      { x: 270, y: 198, w: 106, h: 20, kind: 'stone' },
      { x: 904, y: 198, w: 106, h: 20, kind: 'stone' },
    ],
    pools: [
      pool(260, 696, 120, 'lava'),
      pool(500, 696, 120, 'toxic'),
      pool(740, 696, 120, 'water'),
      pool(940, 696, 110, 'lava'),
      pool(580, 560, 120, 'toxic'),
      pool(260, 414, 110, 'water'),
      pool(910, 414, 110, 'lava'),
      pool(580, 414, 120, 'toxic'),
      pool(96, 268, 110, 'lava'),
      pool(1074, 268, 110, 'water'),
    ],
    plates: [
      { id: 'l5_plateL', x: 86, y: 258, w: 58, h: 10, color: '#10b981' },
      { id: 'l5_plateR', x: 1136, y: 258, w: 58, h: 10, color: '#10b981' },
    ],
    levers: [
      { id: 'l5_levGold', x: 430, y: 696, color: '#f59e0b', state: false },
      { id: 'l5_levCyan', x: 120, y: 560, color: '#22d3ee', state: false },
      { id: 'l5_levRuby', x: 1070, y: 414, color: '#ef4444', state: false },
    ],
    doors: [
      {
        id: 'l5_doorWest',
        x: 472,
        y: 342,
        w: 26,
        h: 72,
        color: '#f59e0b',
        openOffset: { x: 0, y: -68 },
        activators: ['l5_levGold'],
        require: 'any',
        speed: 195,
      },
      {
        id: 'l5_doorEast',
        x: 782,
        y: 342,
        w: 26,
        h: 72,
        color: '#22d3ee',
        openOffset: { x: 0, y: -68 },
        activators: ['l5_levCyan'],
        require: 'any',
        speed: 195,
      },
    ],
    elevators: [
      {
        id: 'l5_elevRuby',
        x: 1152,
        y: 414,
        w: 96,
        h: 20,
        targetX: 1152,
        targetY: 268,
        speed: 130,
        color: '#ef4444',
        activators: ['l5_levRuby'],
        require: 'any',
      },
      {
        id: 'l5_elevFinal',
        x: 590,
        y: 292,
        w: 100,
        h: 20,
        targetX: 590,
        targetY: 154,
        speed: 125,
        color: '#10b981',
        activators: ['l5_plateL', 'l5_plateR'],
        require: 'any',
      },
    ],
    movingPlatforms: [
      {
        id: 'l5_mpTop',
        x: 400,
        y: 268,
        w: 106,
        h: 20,
        targetX: 774,
        targetY: 268,
        speed: 104,
        waitTime: 0.4,
        color: '#fcd34d',
      },
      {
        id: 'l5_mpLeft',
        x: 40,
        y: 414,
        w: 94,
        h: 20,
        targetX: 40,
        targetY: 268,
        speed: 88,
        waitTime: 0.5,
        color: '#fcd34d',
      },
    ],
    boxes: [
      { id: 'l5_box1', x: 300, y: 232, w: 36, h: 36 },
    ],
    fans: [
      { id: 'l5_fanCenter', x: 520, y: 292, w: 60, h: 122, force: 1960, maxLift: -285, color: '#fbbf24' },
    ],
    gems: [
      { id: 'l5_f1', x: 320, y: 652, type: 'fire' },
      { id: 'l5_w1', x: 800, y: 652, type: 'water' },
      { id: 'l5_f2', x: 995, y: 652, type: 'fire' },
      { id: 'l5_w2', x: 315, y: 368, type: 'water' },
      { id: 'l5_f3', x: 965, y: 368, type: 'fire' },
      { id: 'l5_f4', x: 151, y: 222, type: 'fire' },
      { id: 'l5_w3', x: 1129, y: 222, type: 'water' },
      { id: 'l5_w4', x: 640, y: 248, type: 'water' },
      { id: 'l5_f5', x: 640, y: 500, type: 'fire' },
      { id: 'l5_w5', x: 470, y: 510, type: 'water' },
    ],
    exits: {
      fire: { x: 560, y: 154 },
      water: { x: 720, y: 154 },
    },
  };

  const LEVELS = [level1, level2, level3, level4, level5];

  global.FBWG = global.FBWG || {};
  global.FBWG.Levels = {
    WORLD_W,
    WORLD_H,
    list: LEVELS,
    count: LEVELS.length,
    get(index) {
      return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
    },
  };
})(window);
