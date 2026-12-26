/* ============================================================================
 * levels.js — 5 handcrafted, geometrically verified cooperative temple levels
 * Virtual world size: 1280 x 720
 * Physics reference:
 *   Max jump apex  ~= 126 px  (comfortable step: <= 96 px)
 *   Max flat jump  ~= 204 px  (comfortable gap:  <= 150 px)
 *   Player hitbox   = 28 x 46
 * ============================================================================ */
(function (global) {
  'use strict';

  const WORLD_W = 1280;
  const WORLD_H = 720;

  // Helper to build standard outer boundary walls
  function outerWalls(kind) {
    const t = 24;
    return [
      { x: 0, y: 0, w: WORLD_W, h: t, kind },          // ceiling
      { x: 0, y: WORLD_H - t, w: WORLD_W, h: t, kind }, // floor
      { x: 0, y: t, w: t, h: WORLD_H - 2 * t, kind }, // left wall
      { x: WORLD_W - t, y: t, w: t, h: WORLD_H - 2 * t, kind }, // right wall
    ];
  }

  // Helper for a pool resting slightly recessed over a walkable floor band
  // Adjacent floor top = floorY, pool liquid surface = floorY - 2, basin is floorY + 6
  function pool(x, floorY, w, type) {
    return { x, y: floorY - 2, w, h: 16, type };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 1: FOREST TEMPLE
  // Teaches: Elemental pools (lava, water, toxic), gems, pressure plates, doors,
  //          and reaching the twin exits together.
  // ---------------------------------------------------------------------------
  const level1 = {
    id: 0,
    name: 'Forest Temple',
    subtitle: 'Elemental Pools & Pressure Plates',
    theme: 'forest',
    parTime: 48,
    spawn: {
      fire: { x: 84, y: 696 },
      water: { x: 146, y: 696 },
    },
    solids: [
      ...outerWalls('stone'),

      // Tier 2 (y=560) — right-to-left platforming after elemental pools
      { x: 24, y: 560, w: 940, h: 28, kind: 'moss' },
      // Step up from ground (696 -> 618 -> 560): 78px then 58px
      { x: 1090, y: 618, w: 166, h: 26, kind: 'stone' },
      { x: 964, y: 560, w: 120, h: 28, kind: 'stone' },

      // Tier 3 (y=416) — left-to-right across a toxic pit & plate-gated bridge
      // Step up from Tier 2 (560 -> 488 -> 416): 72px then 72px
      { x: 24, y: 488, w: 130, h: 26, kind: 'stone' },
      { x: 180, y: 416, w: 1076, h: 28, kind: 'moss' },

      // Tier 4 (y=268) — split cooperative gallery
      // Step up from Tier 3 (416 -> 342 -> 268): 74px then 74px
      { x: 1126, y: 342, w: 130, h: 26, kind: 'stone' },
      { x: 24, y: 268, w: 1060, h: 28, kind: 'moss' },

      // Exit Sanctum (y=164) — twin exits behind a final plate-assisted ascent
      // Step up from Tier 4 (268 -> 196 -> 164): 72px then 32px
      { x: 24, y: 196, w: 110, h: 26, kind: 'stone' },
      { x: 160, y: 164, w: 540, h: 28, kind: 'moss' },
      // Upper right sanctuary alcove connected by jump (gap 76px)
      { x: 776, y: 164, w: 480, h: 28, kind: 'moss' },

      // Small mid-air safety ledge over the lava/water section on Tier 2
      { x: 480, y: 492, w: 100, h: 18, kind: 'stone' },
      // Guard pillar above door1 so players must pass through door1 on Tier 3
      { x: 640, y: 296, w: 32, h: 48, kind: 'pillar' },
    ],
    pools: [
      // Ground floor: lava (Fireboy walks, Watergirl jumps over) & water (Watergirl walks, Fireboy jumps)
      pool(330, 696, 130, 'lava'),
      pool(620, 696, 130, 'water'),
      // Tier 2: toxic pool (BOTH must jump over!)
      pool(590, 560, 120, 'toxic'),
      // Tier 2: water & lava strips near left
      pool(250, 560, 120, 'water'),
      // Tier 3: lava & water guarding gem lanes
      pool(340, 416, 120, 'lava'),
      pool(810, 416, 120, 'water'),
      // Tier 4: toxic moat beneath exit gap approach
      pool(420, 268, 120, 'toxic'),
    ],
    plates: [
      // Plate A (amber) on Tier 2 holds open Door A (amber) on Tier 3
      // Wait: if Fireboy/Watergirl goes up to Tier 3, someone waits on Plate A OR
      // even better: dual plates (one on Tier 3 left, one on Tier 3 right) so BOTH can pass through!
      { id: 'l1_plateA1', x: 224, y: 406, w: 60, h: 10, color: '#f59e0b' },
      { id: 'l1_plateA2', x: 718, y: 406, w: 60, h: 10, color: '#f59e0b' },
      // Plate B (emerald) holds Elevator B down on Tier 4 right side so the partner rides up
      { id: 'l1_plateB', x: 240, y: 258, w: 62, h: 10, color: '#10b981' },
      { id: 'l1_plateB2', x: 960, y: 154, w: 62, h: 10, color: '#10b981' },
    ],
    levers: [],
    doors: [
      {
        id: 'l1_doorA',
        x: 642,
        y: 344,
        w: 28,
        h: 72,
        color: '#f59e0b',
        openOffset: { x: 0, y: -68 },
        activators: ['l1_plateA1', 'l1_plateA2'],
        require: 'any',
        speed: 190,
      },
    ],
    elevators: [
      {
        id: 'l1_elevB',
        x: 1094,
        y: 268,
        w: 96,
        h: 22,
        targetX: 1094,
        targetY: 164,
        speed: 130,
        color: '#10b981',
        activators: ['l1_plateB', 'l1_plateB2'],
        require: 'any',
      },
    ],
    movingPlatforms: [],
    gems: [
      { id: 'l1_f1', x: 395, y: 652, type: 'fire' },
      { id: 'l1_w1', x: 685, y: 652, type: 'water' },
      { id: 'l1_f2', x: 530, y: 454, type: 'fire' },
      { id: 'l1_w2', x: 310, y: 516, type: 'water' },
      { id: 'l1_f3', x: 400, y: 372, type: 'fire' },
      { id: 'l1_w3', x: 870, y: 372, type: 'water' },
      { id: 'l1_f4', x: 740, y: 120, type: 'fire' },
      { id: 'l1_w4', x: 600, y: 224, type: 'water' },
    ],
    exits: {
      fire: { x: 340, y: 164 },
      water: { x: 446, y: 164 },
    },
  };

  // ---------------------------------------------------------------------------
  // LEVEL 2: LIGHT TEMPLE
  // Introduces: Toggleable levers (stays active once flipped!), dual-gate cooperation,
  //             and linked elevators.
  // ---------------------------------------------------------------------------
  const level2 = {
    id: 1,
    name: 'Light Temple',
    subtitle: 'Sun Levers & Radiant Elevators',
    theme: 'light',
    parTime: 56,
    spawn: {
      fire: { x: 84, y: 696 },
      water: { x: 146, y: 696 },
    },
    solids: [
      ...outerWalls('stone'),

      // Ground divider wall forcing players to split or use lever gate
      { x: 470, y: 572, w: 32, h: 52, kind: 'pillar' },
      // Tier 2 (y=556)
      { x: 24, y: 556, w: 478, h: 28, kind: 'stone' },
      { x: 560, y: 556, w: 490, h: 28, kind: 'stone' },
      // Step up right side from ground (696 -> 624 -> 556)
      { x: 1126, y: 624, w: 130, h: 24, kind: 'stone' },
      { x: 1050, y: 556, w: 96, h: 28, kind: 'stone' },

      // Tier 3 (y=412) — Left side elevator shaft, right side sun beam balcony
      { x: 170, y: 412, w: 930, h: 28, kind: 'stone' },
      { x: 1130, y: 484, w: 126, h: 24, kind: 'stone' },
      // Pillar above Tier 3 middle door
      { x: 642, y: 296, w: 32, h: 44, kind: 'pillar' },

      // Tier 4 (y=268) — Twin-bridge chamber
      { x: 24, y: 268, w: 450, h: 28, kind: 'stone' },
      { x: 540, y: 268, w: 600, h: 28, kind: 'stone' },
      // Step from Tier 3 left to Tier 4
      { x: 24, y: 340, w: 110, h: 24, kind: 'stone' },

      // Exit deck (y=158) on right side
      { x: 760, y: 158, w: 496, h: 28, kind: 'stone' },
      // Left high gem ledge (step up from Tier 4: 268 -> 182 = 86px)
      { x: 24, y: 182, w: 230, h: 24, kind: 'stone' },
      // Stepping pillar to exit deck (760 -> 630 gap manageable from Tier 4 + elevator)
      { x: 580, y: 210, w: 110, h: 20, kind: 'stone' },
    ],
    pools: [
      pool(260, 696, 120, 'water'),
      pool(680, 696, 130, 'lava'),
      pool(890, 696, 110, 'toxic'),
      pool(230, 556, 120, 'lava'),
      pool(730, 556, 120, 'water'),
      pool(360, 412, 120, 'toxic'),
      pool(820, 412, 120, 'lava'),
      pool(780, 268, 120, 'water'),
    ],
    plates: [
      { id: 'l2_plateG', x: 1000, y: 258, w: 62, h: 10, color: '#38bdf8' },
      { id: 'l2_plateG2', x: 1180, y: 148, w: 62, h: 10, color: '#38bdf8' },
    ],
    levers: [
      // Golden lever on ground left opens the divider door right ahead
      { id: 'l2_lev1', x: 420, y: 696, color: '#fbbf24', state: false },
      // Violet lever on Tier 2 left opens Door 2 on Tier 3
      { id: 'l2_lev2', x: 96, y: 556, color: '#c084fc', state: false },
      // Emerald lever on Tier 3 right activates left elevator from Tier 2 to Tier 3
      { id: 'l2_lev3', x: 1030, y: 412, color: '#34d399', state: false },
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
        speed: 190,
      },
      {
        id: 'l2_door2',
        x: 644,
        y: 340,
        w: 28,
        h: 72,
        color: '#c084fc',
        openOffset: { x: 0, y: -68 },
        activators: ['l2_lev2'],
        require: 'any',
        speed: 190,
      },
    ],
    elevators: [
      {
        id: 'l2_elev1',
        x: 56,
        y: 556,
        w: 96,
        h: 22,
        targetX: 56,
        targetY: 412,
        speed: 130,
        color: '#34d399',
        activators: ['l2_lev3'],
        require: 'any',
      },
      {
        id: 'l2_elev2',
        x: 1146,
        y: 268,
        w: 96,
        h: 22,
        targetX: 1146,
        targetY: 158,
        speed: 130,
        color: '#38bdf8',
        activators: ['l2_plateG', 'l2_plateG2'],
        require: 'any',
      },
    ],
    movingPlatforms: [],
    gems: [
      { id: 'l2_w1', x: 320, y: 652, type: 'water' },
      { id: 'l2_f1', x: 745, y: 652, type: 'fire' },
      { id: 'l2_f2', x: 290, y: 512, type: 'fire' },
      { id: 'l2_w2', x: 790, y: 512, type: 'water' },
      { id: 'l2_f3', x: 880, y: 368, type: 'fire' },
      { id: 'l2_w3', x: 100, y: 140, type: 'water' },
      { id: 'l2_f4', x: 190, y: 140, type: 'fire' },
      { id: 'l2_w4', x: 840, y: 224, type: 'water' },
    ],
    exits: {
      fire: { x: 880, y: 158 },
      water: { x: 990, y: 158 },
    },
  };

  // ---------------------------------------------------------------------------
  // LEVEL 3: ICE TEMPLE
  // Introduces: Slippery ice surfaces & continuously moving platforms!
  // ---------------------------------------------------------------------------
  const level3 = {
    id: 2,
    name: 'Ice Temple',
    subtitle: 'Frozen Ice & Gliding Platforms',
    theme: 'ice',
    parTime: 64,
    spawn: {
      fire: { x: 78, y: 696 },
      water: { x: 138, y: 696 },
    },
    solids: [
      ...outerWalls('ice'),

      // Ground ice slide across mixed pools
      { x: 24, y: 696, w: 1232, h: 24, kind: 'ice' },

      // Tier 2 (y=556) — frozen bridge split with a moving platform gap
      { x: 24, y: 556, w: 340, h: 26, kind: 'ice' },
      { x: 640, y: 556, w: 410, h: 26, kind: 'ice' },
      { x: 1126, y: 626, w: 130, h: 24, kind: 'ice' },
      { x: 1060, y: 556, w: 120, h: 26, kind: 'ice' },

      // Tier 3 (y=404) — slippery ledge with hazards + vertical glider on right
      { x: 24, y: 404, w: 130, h: 26, kind: 'ice' },
      { x: 24, y: 480, w: 110, h: 24, kind: 'ice' },
      { x: 210, y: 404, w: 800, h: 26, kind: 'ice' },
      // Small pillar above door
      { x: 540, y: 290, w: 32, h: 42, kind: 'pillar' },

      // Tier 4 (y=252) — twin ice platforms + moving ferry
      { x: 24, y: 252, w: 430, h: 26, kind: 'ice' },
      { x: 840, y: 252, w: 416, h: 26, kind: 'ice' },

      // Exit Shrine (y=152) — center sky sanctuary!
      { x: 430, y: 152, w: 420, h: 26, kind: 'ice' },
      // Step-ups on left and right to center sanctuary (252 -> 152 = 100px, add step at 202 for comfort)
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
      pool(980, 252, 110, 'lava'),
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
        speed: 190,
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
        speed: 125,
        color: '#f97316',
        activators: ['l3_lev1'],
        require: 'any',
      },
    ],
    movingPlatforms: [
      // Horizontal glider across Tier 2 gap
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
      // Vertical lift on right edge between Tier 3 and Tier 4 backup / fast ride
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
      // Upper horizontal ice ferry across Tier 4 chasm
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
    gems: [
      { id: 'l3_w1', x: 370, y: 652, type: 'water' },
      { id: 'l3_f1', x: 890, y: 652, type: 'fire' },
      { id: 'l3_w2', x: 800, y: 512, type: 'water' },
      { id: 'l3_f2', x: 410, y: 360, type: 'fire' },
      { id: 'l3_w3', x: 245, y: 208, type: 'water' },
      { id: 'l3_f3', x: 1035, y: 208, type: 'fire' },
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
  // Introduces: Multi-switch Crystal Gates (require BOTH activators!),
  //             cross-level teamwork, and elevated crystal shafts.
  // ---------------------------------------------------------------------------
  const level4 = {
    id: 3,
    name: 'Crystal Temple',
    subtitle: 'Twin Crystal Locks & Dual Switches',
    theme: 'crystal',
    parTime: 74,
    spawn: {
      fire: { x: 86, y: 696 },
      water: { x: 1194, y: 696 }, // Players start separated on opposite sides!
    },
    solids: [
      ...outerWalls('stone'),

      // Center ground divider tower — players must cooperate to meet or ascend!
      { x: 620, y: 560, w: 40, h: 136, kind: 'pillar' },

      // Tier 2 Left & Right wings (y=560)
      { x: 24, y: 560, w: 420, h: 28, kind: 'stone' },
      { x: 836, y: 560, w: 420, h: 28, kind: 'stone' },
      // Step-ups from ground (696 -> 628 -> 560)
      { x: 486, y: 628, w: 104, h: 22, kind: 'stone' },
      { x: 690, y: 628, w: 104, h: 22, kind: 'stone' },

      // Tier 3 (y=414) — wide crystal bridge with dual-lock gate in center
      { x: 170, y: 414, w: 940, h: 28, kind: 'stone' },
      // Step up from Tier 2 outer sides
      { x: 24, y: 486, w: 120, h: 24, kind: 'stone' },
      { x: 1136, y: 486, w: 120, h: 24, kind: 'stone' },
      // Pillars above the center twin-lock crystal gate
      { x: 624, y: 294, w: 32, h: 48, kind: 'pillar' },

      // Tier 4 (y=266) — central crystal prism deck & side alcoves
      { x: 24, y: 266, w: 310, h: 26, kind: 'stone' },
      { x: 450, y: 266, w: 380, h: 26, kind: 'stone' },
      { x: 946, y: 266, w: 310, h: 26, kind: 'stone' },

      // Exit Sanctum (y=154)
      { x: 440, y: 154, w: 400, h: 28, kind: 'stone' },
      // Side jump ledges to reach exit sanctum from Tier 4
      { x: 310, y: 204, w: 96, h: 20, kind: 'stone' },
      { x: 874, y: 204, w: 96, h: 20, kind: 'stone' },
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
      // Crystal plates on Tier 4 wings summon the inner elevators for your partner!
      { id: 'l4_plateE', x: 100, y: 256, w: 60, h: 10, color: '#a855f7' },
      { id: 'l4_plateE2', x: 1120, y: 256, w: 60, h: 10, color: '#a855f7' },
    ],
    levers: [
      // BOTH crystal levers on Tier 2 left & right must be flipped to open Tier 3's Crystal Gate!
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
        require: 'all', // True cooperative crystal lock!
        speed: 190,
      },
    ],
    elevators: [
      // Left elevator lifts Tier 3 -> Tier 4
      {
        id: 'l4_elevL',
        x: 344,
        y: 414,
        w: 96,
        h: 20,
        targetX: 344,
        targetY: 266,
        speed: 120,
        color: '#a855f7',
        activators: ['l4_plateE', 'l4_plateE2'],
        require: 'any',
      },
      // Right elevator lifts Tier 3 -> Tier 4
      {
        id: 'l4_elevR',
        x: 840,
        y: 414,
        w: 96,
        h: 20,
        targetX: 840,
        targetY: 266,
        speed: 120,
        color: '#a855f7',
        activators: ['l4_plateE', 'l4_plateE2'],
        require: 'any',
      },
    ],
    movingPlatforms: [
      // Side oscillating elevators so both players can always climb Tier 3 -> Tier 4 even solo!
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
      fire: { x: 565, y: 154 },
      water: { x: 715, y: 154 },
    },
  };

  // ---------------------------------------------------------------------------
  // LEVEL 5: ANCIENT TEMPLE
  // Grand finale combining every mechanic: levers, plates, multi-door locks,
  // slippery ancient frost bridge, moving platforms, elevators, and toxic pits!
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

      // Tier 2 (y=560) — mixed stone + slippery ice central span
      { x: 24, y: 560, w: 320, h: 26, kind: 'stone' },
      { x: 410, y: 560, w: 460, h: 26, kind: 'ice' },
      { x: 940, y: 560, w: 180, h: 26, kind: 'stone' },
      // Step up right side from ground
      { x: 1126, y: 628, w: 130, h: 24, kind: 'stone' },
      { x: 1090, y: 560, w: 80, h: 26, kind: 'stone' },

      // Tier 3 (y=414) — dual lock fortress
      { x: 150, y: 414, w: 980, h: 26, kind: 'stone' },
      { x: 24, y: 486, w: 100, h: 24, kind: 'stone' },
      // Pillars framing twin doors on Tier 3
      { x: 470, y: 292, w: 30, h: 50, kind: 'pillar' },
      { x: 780, y: 292, w: 30, h: 50, kind: 'pillar' },

      // Tier 4 (y=268) — ancient sky bridges
      { x: 24, y: 268, w: 360, h: 26, kind: 'stone' },
      { x: 896, y: 268, w: 360, h: 26, kind: 'stone' },
      // Small central stepping altar above Tier 3 door section
      { x: 580, y: 292, w: 120, h: 22, kind: 'stone' },

      // Grand Sanctum Exit Terrace (y=154)
      { x: 410, y: 154, w: 460, h: 28, kind: 'stone' },
      // Side approach ledges (268 -> 196 -> 154)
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
      pool(170, 268, 110, 'lava'),
      pool(1000, 268, 110, 'water'),
    ],
    plates: [
      // Hold plates on Tier 2 left/right or Tier 3 open the emerald sanctum elevator
      { id: 'l5_plateL', x: 86, y: 258, w: 58, h: 10, color: '#10b981' },
      { id: 'l5_plateR', x: 1136, y: 258, w: 58, h: 10, color: '#10b981' },
    ],
    levers: [
      // Gold lever on ground opens West Gate on Tier 3
      { id: 'l5_levGold', x: 430, y: 696, color: '#f59e0b', state: false },
      // Cyan lever on Tier 2 opens East Gate on Tier 3
      { id: 'l5_levCyan', x: 120, y: 560, color: '#22d3ee', state: false },
      // Crimson lever on Tier 3 right opens final Sanctum Elevator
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
        speed: 120,
        color: '#10b981',
        activators: ['l5_plateL', 'l5_plateR'],
        require: 'any',
      },
    ],
    movingPlatforms: [
      // Glider across Tier 4 chasm between West Wing and East Wing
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
      // Left vertical ferry Tier 3 -> Tier 4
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
    gems: [
      { id: 'l5_f1', x: 320, y: 652, type: 'fire' },
      { id: 'l5_w1', x: 800, y: 652, type: 'water' },
      { id: 'l5_f2', x: 995, y: 652, type: 'fire' },
      { id: 'l5_w2', x: 315, y: 368, type: 'water' },
      { id: 'l5_f3', x: 965, y: 368, type: 'fire' },
      { id: 'l5_f4', x: 225, y: 222, type: 'fire' },
      { id: 'l5_w3', x: 1055, y: 222, type: 'water' },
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
