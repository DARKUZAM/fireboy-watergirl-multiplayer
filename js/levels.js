/* ============================================================================
 * levels.js — 5 spacious 1600x900 cooperative temples with generous ~150-165px
 * vertical corridor headroom so full jumps NEVER bonk ceilings above pools!
 * ============================================================================ */
(function (global) {
  'use strict';

  const WORLD_W = 1600;
  const WORLD_H = 900;

  const LEVELS = [
  {
    "id": 0,
    "name": "Forest Temple",
    "subtitle": "Classic Zig-Zag, Pools, Levers & Pushable Crate",
    "theme": "forest",
    "parTime": 52,
    "spawn": {
      "fire": {
        "x": 108,
        "y": 876
      },
      "water": {
        "x": 108,
        "y": 703
      }
    },
    "solids": [
      {
        "x": 0,
        "y": 0,
        "w": 1600,
        "h": 24,
        "kind": "stone"
      },
      {
        "x": 0,
        "y": 876,
        "w": 1600,
        "h": 24,
        "kind": "stone"
      },
      {
        "x": 0,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "stone"
      },
      {
        "x": 1576,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "stone"
      },
      {
        "x": 24,
        "y": 703,
        "w": 406,
        "h": 22,
        "kind": "moss"
      },
      {
        "x": 1370,
        "y": 785,
        "w": 206,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 525,
        "y": 698,
        "w": 863,
        "h": 22,
        "kind": "moss"
      },
      {
        "x": 24,
        "y": 535,
        "w": 1181,
        "h": 22,
        "kind": "moss"
      },
      {
        "x": 1408,
        "y": 615,
        "w": 168,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 650,
        "y": 490,
        "w": 163,
        "h": 45,
        "kind": "stone"
      },
      {
        "x": 225,
        "y": 360,
        "w": 1351,
        "h": 22,
        "kind": "moss"
      },
      {
        "x": 24,
        "y": 448,
        "w": 151,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 925,
        "y": 213,
        "w": 38,
        "h": 57,
        "kind": "pillar"
      },
      {
        "x": 925,
        "y": 185,
        "w": 651,
        "h": 18,
        "kind": "moss"
      },
      {
        "x": 24,
        "y": 190,
        "w": 431,
        "h": 18,
        "kind": "moss"
      },
      {
        "x": 560,
        "y": 195,
        "w": 280,
        "h": 18,
        "kind": "stone"
      }
    ],
    "pools": [
      {
        "x": 571,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 921,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 839,
        "y": 696,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 396,
        "y": 533,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 983,
        "y": 533,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 483,
        "y": 358,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 1183,
        "y": 358,
        "w": 84,
        "h": 15,
        "type": "water"
      }
    ],
    "plates": [
      {
        "id": "l1_plateDoorL",
        "x": 698,
        "y": 350,
        "w": 66,
        "h": 10,
        "color": "#f59e0b"
      },
      {
        "id": "l1_plateDoorR",
        "x": 1053,
        "y": 350,
        "w": 66,
        "h": 10,
        "color": "#f59e0b"
      },
      {
        "id": "l1_plateLift",
        "x": 316,
        "y": 525,
        "w": 66,
        "h": 10,
        "color": "#a855f7"
      },
      {
        "id": "l1_plateLift2",
        "x": 1411,
        "y": 350,
        "w": 66,
        "h": 10,
        "color": "#a855f7"
      }
    ],
    "levers": [
      {
        "id": "l1_levYellow",
        "x": 375,
        "y": 703,
        "color": "#fbbf24",
        "state": false
      }
    ],
    "doors": [
      {
        "id": "l1_doorAmber",
        "x": 928,
        "y": 270,
        "w": 30,
        "h": 90,
        "color": "#f59e0b",
        "openOffset": {
          "x": 0,
          "y": -84
        },
        "activators": [
          "l1_plateDoorL",
          "l1_plateDoorR"
        ],
        "require": "any",
        "speed": 225
      }
    ],
    "elevators": [
      {
        "id": "l1_elevPurple",
        "x": 1230,
        "y": 535,
        "w": 148,
        "h": 22,
        "targetX": 1230,
        "targetY": 360,
        "speed": 155,
        "color": "#a855f7",
        "activators": [
          "l1_plateLift",
          "l1_plateLift2"
        ],
        "require": "any"
      },
      {
        "id": "l1_elevYellow",
        "x": 75,
        "y": 360,
        "w": 133,
        "h": 22,
        "targetX": 75,
        "targetY": 190,
        "speed": 155,
        "color": "#fbbf24",
        "activators": [
          "l1_levYellow"
        ],
        "require": "any"
      }
    ],
    "movingPlatforms": [],
    "boxes": [
      {
        "id": "l1_box1",
        "x": 313,
        "y": 152,
        "w": 38,
        "h": 38
      },
      {
        "id": "l1_box2",
        "x": 800,
        "y": 322,
        "w": 38,
        "h": 38
      }
    ],
    "fans": [],
    "gems": [
      {
        "id": "l1_f1",
        "x": 613,
        "y": 825,
        "type": "fire"
      },
      {
        "id": "l1_w1",
        "x": 963,
        "y": 825,
        "type": "water"
      },
      {
        "id": "l1_w2",
        "x": 438,
        "y": 484,
        "type": "water"
      },
      {
        "id": "l1_f2",
        "x": 1025,
        "y": 484,
        "type": "fire"
      },
      {
        "id": "l1_f3",
        "x": 525,
        "y": 309,
        "type": "fire"
      },
      {
        "id": "l1_w3",
        "x": 1225,
        "y": 309,
        "type": "water"
      },
      {
        "id": "l1_f4",
        "x": 731,
        "y": 154,
        "type": "fire"
      },
      {
        "id": "l1_w4",
        "x": 225,
        "y": 141,
        "type": "water"
      }
    ],
    "exits": {
      "fire": {
        "x": 1275,
        "y": 185
      },
      "water": {
        "x": 1420,
        "y": 185
      }
    }
  },
  {
    "id": 1,
    "name": "Light Temple",
    "subtitle": "Sun Levers, Radiant Elevators & Updrafts",
    "theme": "light",
    "parTime": 58,
    "spawn": {
      "fire": {
        "x": 105,
        "y": 876
      },
      "water": {
        "x": 183,
        "y": 876
      }
    },
    "solids": [
      {
        "x": 0,
        "y": 0,
        "w": 1600,
        "h": 24,
        "kind": "stone"
      },
      {
        "x": 0,
        "y": 876,
        "w": 1600,
        "h": 24,
        "kind": "stone"
      },
      {
        "x": 0,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "stone"
      },
      {
        "x": 1576,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "stone"
      },
      {
        "x": 588,
        "y": 703,
        "w": 40,
        "h": 77,
        "kind": "pillar"
      },
      {
        "x": 24,
        "y": 683,
        "w": 604,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 700,
        "y": 683,
        "w": 613,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 1408,
        "y": 778,
        "w": 168,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 1313,
        "y": 683,
        "w": 120,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 213,
        "y": 510,
        "w": 1162,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 1413,
        "y": 600,
        "w": 163,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 803,
        "y": 360,
        "w": 40,
        "h": 60,
        "kind": "pillar"
      },
      {
        "x": 24,
        "y": 335,
        "w": 569,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 675,
        "y": 335,
        "w": 750,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 24,
        "y": 423,
        "w": 144,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 950,
        "y": 175,
        "w": 626,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 24,
        "y": 228,
        "w": 294,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 725,
        "y": 258,
        "w": 138,
        "h": 18,
        "kind": "stone"
      }
    ],
    "pools": [
      {
        "x": 358,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 889,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 1139,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 321,
        "y": 681,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 946,
        "y": 681,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 483,
        "y": 508,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 1058,
        "y": 508,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 1008,
        "y": 333,
        "w": 84,
        "h": 15,
        "type": "water"
      }
    ],
    "plates": [
      {
        "id": "l2_plateG",
        "x": 1256,
        "y": 325,
        "w": 66,
        "h": 10,
        "color": "#38bdf8"
      },
      {
        "id": "l2_plateG2",
        "x": 1481,
        "y": 165,
        "w": 66,
        "h": 10,
        "color": "#38bdf8"
      }
    ],
    "levers": [
      {
        "id": "l2_lev1",
        "x": 525,
        "y": 876,
        "color": "#fbbf24",
        "state": false
      },
      {
        "id": "l2_lev2",
        "x": 233,
        "y": 683,
        "color": "#c084fc",
        "state": false
      },
      {
        "id": "l2_lev3",
        "x": 1288,
        "y": 510,
        "color": "#34d399",
        "state": false
      }
    ],
    "doors": [
      {
        "id": "l2_door1",
        "x": 590,
        "y": 780,
        "w": 30,
        "h": 96,
        "color": "#fbbf24",
        "openOffset": {
          "x": 0,
          "y": -90
        },
        "activators": [
          "l2_lev1"
        ],
        "require": "any",
        "speed": 225
      },
      {
        "id": "l2_door2",
        "x": 805,
        "y": 420,
        "w": 30,
        "h": 90,
        "color": "#c084fc",
        "openOffset": {
          "x": 0,
          "y": -84
        },
        "activators": [
          "l2_lev2"
        ],
        "require": "any",
        "speed": 225
      }
    ],
    "elevators": [
      {
        "id": "l2_elev1",
        "x": 70,
        "y": 683,
        "w": 120,
        "h": 22,
        "targetX": 70,
        "targetY": 510,
        "speed": 155,
        "color": "#34d399",
        "activators": [
          "l2_lev3"
        ],
        "require": "any"
      },
      {
        "id": "l2_elev2",
        "x": 1433,
        "y": 335,
        "w": 120,
        "h": 22,
        "targetX": 1433,
        "targetY": 175,
        "speed": 155,
        "color": "#38bdf8",
        "activators": [
          "l2_plateG",
          "l2_plateG2"
        ],
        "require": "any"
      }
    ],
    "movingPlatforms": [],
    "boxes": [
      {
        "id": "l2_box1",
        "x": 1163,
        "y": 297,
        "w": 38,
        "h": 38
      }
    ],
    "fans": [
      {
        "id": "l2_fan1",
        "x": 1458,
        "y": 335,
        "w": 85,
        "h": 265,
        "force": 2050,
        "maxLift": -320,
        "color": "#fde047"
      }
    ],
    "gems": [
      {
        "id": "l2_w1",
        "x": 400,
        "y": 827,
        "type": "water"
      },
      {
        "id": "l2_f1",
        "x": 931,
        "y": 827,
        "type": "fire"
      },
      {
        "id": "l2_f2",
        "x": 363,
        "y": 634,
        "type": "fire"
      },
      {
        "id": "l2_w2",
        "x": 988,
        "y": 634,
        "type": "water"
      },
      {
        "id": "l2_f3",
        "x": 1100,
        "y": 461,
        "type": "fire"
      },
      {
        "id": "l2_w3",
        "x": 125,
        "y": 181,
        "type": "water"
      },
      {
        "id": "l2_f4",
        "x": 238,
        "y": 181,
        "type": "fire"
      },
      {
        "id": "l2_w4",
        "x": 1050,
        "y": 286,
        "type": "water"
      }
    ],
    "exits": {
      "fire": {
        "x": 1100,
        "y": 175
      },
      "water": {
        "x": 1238,
        "y": 175
      }
    }
  },
  {
    "id": 2,
    "name": "Ice Temple",
    "subtitle": "Frozen Traction, Moving Ferries & Frost Fan",
    "theme": "ice",
    "parTime": 64,
    "spawn": {
      "fire": {
        "x": 98,
        "y": 876
      },
      "water": {
        "x": 173,
        "y": 876
      }
    },
    "solids": [
      {
        "x": 0,
        "y": 0,
        "w": 1600,
        "h": 24,
        "kind": "ice"
      },
      {
        "x": 0,
        "y": 876,
        "w": 1600,
        "h": 24,
        "kind": "ice"
      },
      {
        "x": 0,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "ice"
      },
      {
        "x": 1576,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "ice"
      },
      {
        "x": 24,
        "y": 876,
        "w": 1552,
        "h": 24,
        "kind": "ice"
      },
      {
        "x": 24,
        "y": 695,
        "w": 431,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 800,
        "y": 695,
        "w": 513,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 1408,
        "y": 783,
        "w": 168,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 1325,
        "y": 695,
        "w": 150,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 24,
        "y": 505,
        "w": 169,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 24,
        "y": 600,
        "w": 144,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 263,
        "y": 505,
        "w": 1000,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 675,
        "y": 363,
        "w": 40,
        "h": 52,
        "kind": "pillar"
      },
      {
        "x": 24,
        "y": 315,
        "w": 544,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 1050,
        "y": 315,
        "w": 526,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 538,
        "y": 190,
        "w": 525,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 388,
        "y": 245,
        "w": 112,
        "h": 18,
        "kind": "ice"
      },
      {
        "x": 1100,
        "y": 245,
        "w": 113,
        "h": 18,
        "kind": "ice"
      }
    ],
    "pools": [
      {
        "x": 421,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 746,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 1071,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 958,
        "y": 693,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 471,
        "y": 503,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 946,
        "y": 503,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 264,
        "y": 313,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 1334,
        "y": 313,
        "w": 84,
        "h": 15,
        "type": "lava"
      }
    ],
    "plates": [
      {
        "id": "l3_plateA",
        "x": 326,
        "y": 495,
        "w": 66,
        "h": 10,
        "color": "#06b6d4"
      },
      {
        "id": "l3_plateA2",
        "x": 806,
        "y": 495,
        "w": 66,
        "h": 10,
        "color": "#06b6d4"
      }
    ],
    "levers": [
      {
        "id": "l3_lev1",
        "x": 150,
        "y": 695,
        "color": "#f97316",
        "state": false
      }
    ],
    "doors": [
      {
        "id": "l3_doorA",
        "x": 678,
        "y": 415,
        "w": 30,
        "h": 90,
        "color": "#06b6d4",
        "openOffset": {
          "x": 0,
          "y": -84
        },
        "activators": [
          "l3_plateA",
          "l3_plateA2"
        ],
        "require": "any",
        "speed": 225
      }
    ],
    "elevators": [
      {
        "id": "l3_elev1",
        "x": 1408,
        "y": 505,
        "w": 130,
        "h": 22,
        "targetX": 1408,
        "targetY": 315,
        "speed": 155,
        "color": "#f97316",
        "activators": [
          "l3_lev1"
        ],
        "require": "any"
      }
    ],
    "movingPlatforms": [
      {
        "id": "l3_mp1",
        "x": 483,
        "y": 695,
        "w": 140,
        "h": 22,
        "targetX": 633,
        "targetY": 695,
        "speed": 112,
        "waitTime": 0.4,
        "color": "#7dd3fc"
      },
      {
        "id": "l3_mp2",
        "x": 1275,
        "y": 505,
        "w": 110,
        "h": 22,
        "targetX": 1275,
        "targetY": 363,
        "speed": 104,
        "waitTime": 0.5,
        "color": "#7dd3fc"
      },
      {
        "id": "l3_mp3",
        "x": 590,
        "y": 315,
        "w": 140,
        "h": 22,
        "targetX": 885,
        "targetY": 315,
        "speed": 127,
        "waitTime": 0.35,
        "color": "#bae6fd"
      }
    ],
    "boxes": [
      {
        "id": "l3_box1",
        "x": 608,
        "y": 467,
        "w": 38,
        "h": 38
      }
    ],
    "fans": [
      {
        "id": "l3_fan1",
        "x": 195,
        "y": 505,
        "w": 65,
        "h": 190,
        "force": 2050,
        "maxLift": -320,
        "color": "#7dd3fc"
      }
    ],
    "gems": [
      {
        "id": "l3_w1",
        "x": 463,
        "y": 827,
        "type": "water"
      },
      {
        "id": "l3_f1",
        "x": 1113,
        "y": 827,
        "type": "fire"
      },
      {
        "id": "l3_w2",
        "x": 1000,
        "y": 646,
        "type": "water"
      },
      {
        "id": "l3_f2",
        "x": 513,
        "y": 456,
        "type": "fire"
      },
      {
        "id": "l3_w3",
        "x": 306,
        "y": 266,
        "type": "water"
      },
      {
        "id": "l3_f3",
        "x": 1376,
        "y": 266,
        "type": "fire"
      },
      {
        "id": "l3_w4",
        "x": 800,
        "y": 251,
        "type": "water"
      },
      {
        "id": "l3_f4",
        "x": 630,
        "y": 629,
        "type": "fire"
      }
    ],
    "exits": {
      "fire": {
        "x": 719,
        "y": 190
      },
      "water": {
        "x": 881,
        "y": 190
      }
    }
  },
  {
    "id": 3,
    "name": "Crystal Temple",
    "subtitle": "Crystal Updrafts & Dual-Switch Locks",
    "theme": "crystal",
    "parTime": 74,
    "spawn": {
      "fire": {
        "x": 108,
        "y": 876
      },
      "water": {
        "x": 1493,
        "y": 876
      }
    },
    "solids": [
      {
        "x": 0,
        "y": 0,
        "w": 1600,
        "h": 24,
        "kind": "stone"
      },
      {
        "x": 0,
        "y": 876,
        "w": 1600,
        "h": 24,
        "kind": "stone"
      },
      {
        "x": 0,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "stone"
      },
      {
        "x": 1576,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "stone"
      },
      {
        "x": 775,
        "y": 700,
        "w": 50,
        "h": 170,
        "kind": "pillar"
      },
      {
        "x": 24,
        "y": 700,
        "w": 531,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 1045,
        "y": 700,
        "w": 531,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 608,
        "y": 785,
        "w": 130,
        "h": 20,
        "kind": "stone"
      },
      {
        "x": 863,
        "y": 785,
        "w": 130,
        "h": 20,
        "kind": "stone"
      },
      {
        "x": 213,
        "y": 518,
        "w": 1175,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 24,
        "y": 608,
        "w": 156,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 1420,
        "y": 608,
        "w": 156,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 780,
        "y": 368,
        "w": 40,
        "h": 60,
        "kind": "pillar"
      },
      {
        "x": 24,
        "y": 333,
        "w": 394,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 563,
        "y": 333,
        "w": 475,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 1183,
        "y": 333,
        "w": 393,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 550,
        "y": 170,
        "w": 500,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 388,
        "y": 248,
        "w": 120,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 1093,
        "y": 248,
        "w": 120,
        "h": 18,
        "kind": "stone"
      }
    ],
    "pools": [
      {
        "x": 327,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 1189,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 258,
        "y": 698,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 1258,
        "y": 698,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 483,
        "y": 516,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 1033,
        "y": 516,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 758,
        "y": 331,
        "w": 84,
        "h": 15,
        "type": "toxic"
      }
    ],
    "plates": [
      {
        "id": "l4_plateE",
        "x": 130,
        "y": 323,
        "w": 66,
        "h": 10,
        "color": "#a855f7"
      },
      {
        "id": "l4_plateE2",
        "x": 1405,
        "y": 323,
        "w": 66,
        "h": 10,
        "color": "#a855f7"
      }
    ],
    "levers": [
      {
        "id": "l4_levL",
        "x": 475,
        "y": 700,
        "color": "#ec4899",
        "state": false
      },
      {
        "id": "l4_levR",
        "x": 1125,
        "y": 700,
        "color": "#ec4899",
        "state": false
      }
    ],
    "doors": [
      {
        "id": "l4_doorCrystal",
        "x": 783,
        "y": 428,
        "w": 30,
        "h": 90,
        "color": "#ec4899",
        "openOffset": {
          "x": 0,
          "y": -84
        },
        "activators": [
          "l4_levL",
          "l4_levR"
        ],
        "require": "all",
        "speed": 225
      }
    ],
    "elevators": [
      {
        "id": "l4_elevL",
        "x": 430,
        "y": 518,
        "w": 120,
        "h": 22,
        "targetX": 430,
        "targetY": 333,
        "speed": 155,
        "color": "#a855f7",
        "activators": [
          "l4_plateE",
          "l4_plateE2"
        ],
        "require": "any"
      },
      {
        "id": "l4_elevR",
        "x": 1050,
        "y": 518,
        "w": 120,
        "h": 22,
        "targetX": 1050,
        "targetY": 333,
        "speed": 155,
        "color": "#a855f7",
        "activators": [
          "l4_plateE",
          "l4_plateE2"
        ],
        "require": "any"
      }
    ],
    "movingPlatforms": [
      {
        "id": "l4_mpL",
        "x": 70,
        "y": 518,
        "w": 123,
        "h": 22,
        "targetX": 70,
        "targetY": 333,
        "speed": 101,
        "waitTime": 0.6,
        "color": "#d8b4fe"
      },
      {
        "id": "l4_mpR",
        "x": 1408,
        "y": 518,
        "w": 123,
        "h": 22,
        "targetX": 1408,
        "targetY": 333,
        "speed": 101,
        "waitTime": 0.6,
        "color": "#d8b4fe"
      }
    ],
    "boxes": [],
    "fans": [
      {
        "id": "l4_fanL",
        "x": 425,
        "y": 333,
        "w": 90,
        "h": 185,
        "force": 2050,
        "maxLift": -320,
        "color": "#e879f9"
      },
      {
        "id": "l4_fanR",
        "x": 1085,
        "y": 333,
        "w": 90,
        "h": 185,
        "force": 2050,
        "maxLift": -320,
        "color": "#e879f9"
      }
    ],
    "gems": [
      {
        "id": "l4_f1",
        "x": 369,
        "y": 827,
        "type": "fire"
      },
      {
        "id": "l4_w1",
        "x": 1231,
        "y": 827,
        "type": "water"
      },
      {
        "id": "l4_w2",
        "x": 300,
        "y": 651,
        "type": "water"
      },
      {
        "id": "l4_f2",
        "x": 1300,
        "y": 651,
        "type": "fire"
      },
      {
        "id": "l4_f3",
        "x": 525,
        "y": 466,
        "type": "fire"
      },
      {
        "id": "l4_w3",
        "x": 1075,
        "y": 466,
        "type": "water"
      },
      {
        "id": "l4_f4",
        "x": 800,
        "y": 269,
        "type": "fire"
      },
      {
        "id": "l4_w4",
        "x": 288,
        "y": 279,
        "type": "water"
      }
    ],
    "exits": {
      "fire": {
        "x": 706,
        "y": 170
      },
      "water": {
        "x": 894,
        "y": 170
      }
    }
  },
  {
    "id": 4,
    "name": "Ancient Temple",
    "subtitle": "The Twin Sanctum Finale",
    "theme": "ancient",
    "parTime": 86,
    "spawn": {
      "fire": {
        "x": 93,
        "y": 876
      },
      "water": {
        "x": 165,
        "y": 876
      }
    },
    "solids": [
      {
        "x": 0,
        "y": 0,
        "w": 1600,
        "h": 24,
        "kind": "stone"
      },
      {
        "x": 0,
        "y": 876,
        "w": 1600,
        "h": 24,
        "kind": "stone"
      },
      {
        "x": 0,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "stone"
      },
      {
        "x": 1576,
        "y": 24,
        "w": 24,
        "h": 852,
        "kind": "stone"
      },
      {
        "x": 24,
        "y": 700,
        "w": 406,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 513,
        "y": 700,
        "w": 575,
        "h": 22,
        "kind": "ice"
      },
      {
        "x": 1175,
        "y": 700,
        "w": 225,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 1408,
        "y": 785,
        "w": 168,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 1363,
        "y": 700,
        "w": 100,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 188,
        "y": 518,
        "w": 1225,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 24,
        "y": 608,
        "w": 131,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 588,
        "y": 365,
        "w": 37,
        "h": 63,
        "kind": "pillar"
      },
      {
        "x": 975,
        "y": 365,
        "w": 38,
        "h": 63,
        "kind": "pillar"
      },
      {
        "x": 24,
        "y": 335,
        "w": 456,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 1120,
        "y": 335,
        "w": 456,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 725,
        "y": 342,
        "w": 150,
        "h": 20,
        "kind": "stone"
      },
      {
        "x": 513,
        "y": 193,
        "w": 575,
        "h": 22,
        "kind": "stone"
      },
      {
        "x": 338,
        "y": 248,
        "w": 132,
        "h": 18,
        "kind": "stone"
      },
      {
        "x": 1130,
        "y": 248,
        "w": 133,
        "h": 18,
        "kind": "stone"
      }
    ],
    "pools": [
      {
        "x": 358,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 658,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 958,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 1202,
        "y": 874,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 758,
        "y": 698,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 352,
        "y": 516,
        "w": 84,
        "h": 15,
        "type": "water"
      },
      {
        "x": 1164,
        "y": 516,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 758,
        "y": 516,
        "w": 84,
        "h": 15,
        "type": "toxic"
      },
      {
        "x": 147,
        "y": 333,
        "w": 84,
        "h": 15,
        "type": "lava"
      },
      {
        "x": 1369,
        "y": 333,
        "w": 84,
        "h": 15,
        "type": "water"
      }
    ],
    "plates": [
      {
        "id": "l5_plateL",
        "x": 111,
        "y": 325,
        "w": 66,
        "h": 10,
        "color": "#10b981"
      },
      {
        "id": "l5_plateR",
        "x": 1423,
        "y": 325,
        "w": 66,
        "h": 10,
        "color": "#10b981"
      }
    ],
    "levers": [
      {
        "id": "l5_levGold",
        "x": 538,
        "y": 876,
        "color": "#f59e0b",
        "state": false
      },
      {
        "id": "l5_levCyan",
        "x": 150,
        "y": 700,
        "color": "#22d3ee",
        "state": false
      },
      {
        "id": "l5_levRuby",
        "x": 1338,
        "y": 518,
        "color": "#ef4444",
        "state": false
      }
    ],
    "doors": [
      {
        "id": "l5_doorWest",
        "x": 590,
        "y": 428,
        "w": 30,
        "h": 90,
        "color": "#f59e0b",
        "openOffset": {
          "x": 0,
          "y": -84
        },
        "activators": [
          "l5_levGold"
        ],
        "require": "any",
        "speed": 225
      },
      {
        "id": "l5_doorEast",
        "x": 978,
        "y": 428,
        "w": 30,
        "h": 90,
        "color": "#22d3ee",
        "openOffset": {
          "x": 0,
          "y": -84
        },
        "activators": [
          "l5_levCyan"
        ],
        "require": "any",
        "speed": 225
      }
    ],
    "elevators": [
      {
        "id": "l5_elevRuby",
        "x": 1440,
        "y": 518,
        "w": 120,
        "h": 22,
        "targetX": 1440,
        "targetY": 335,
        "speed": 155,
        "color": "#ef4444",
        "activators": [
          "l5_levRuby"
        ],
        "require": "any"
      },
      {
        "id": "l5_elevFinal",
        "x": 738,
        "y": 342,
        "w": 125,
        "h": 22,
        "targetX": 738,
        "targetY": 193,
        "speed": 155,
        "color": "#10b981",
        "activators": [
          "l5_plateL",
          "l5_plateR"
        ],
        "require": "any"
      }
    ],
    "movingPlatforms": [
      {
        "id": "l5_mpTop",
        "x": 500,
        "y": 335,
        "w": 133,
        "h": 22,
        "targetX": 968,
        "targetY": 335,
        "speed": 123,
        "waitTime": 0.4,
        "color": "#fcd34d"
      },
      {
        "id": "l5_mpLeft",
        "x": 50,
        "y": 518,
        "w": 118,
        "h": 22,
        "targetX": 50,
        "targetY": 335,
        "speed": 104,
        "waitTime": 0.5,
        "color": "#fcd34d"
      }
    ],
    "boxes": [
      {
        "id": "l5_box1",
        "x": 375,
        "y": 297,
        "w": 38,
        "h": 38
      }
    ],
    "fans": [
      {
        "id": "l5_fanCenter",
        "x": 650,
        "y": 342,
        "w": 75,
        "h": 176,
        "force": 2050,
        "maxLift": -320,
        "color": "#fbbf24"
      }
    ],
    "gems": [
      {
        "id": "l5_f1",
        "x": 400,
        "y": 827,
        "type": "fire"
      },
      {
        "id": "l5_w1",
        "x": 1000,
        "y": 827,
        "type": "water"
      },
      {
        "id": "l5_f2",
        "x": 1244,
        "y": 827,
        "type": "fire"
      },
      {
        "id": "l5_w2",
        "x": 394,
        "y": 466,
        "type": "water"
      },
      {
        "id": "l5_f3",
        "x": 1206,
        "y": 466,
        "type": "fire"
      },
      {
        "id": "l5_f4",
        "x": 189,
        "y": 284,
        "type": "fire"
      },
      {
        "id": "l5_w3",
        "x": 1411,
        "y": 284,
        "type": "water"
      },
      {
        "id": "l5_w4",
        "x": 800,
        "y": 316,
        "type": "water"
      },
      {
        "id": "l5_f5",
        "x": 800,
        "y": 631,
        "type": "fire"
      },
      {
        "id": "l5_w5",
        "x": 588,
        "y": 644,
        "type": "water"
      }
    ],
    "exits": {
      "fire": {
        "x": 700,
        "y": 193
      },
      "water": {
        "x": 900,
        "y": 193
      }
    }
  }
];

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
