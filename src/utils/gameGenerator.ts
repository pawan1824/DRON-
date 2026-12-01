import { BatteryPickup, GameMode, StormHazard, WaypointTarget } from '../types/drone';

export interface GeneratedArena {
  targets: WaypointTarget[];
  pickups: BatteryPickup[];
  hazards: StormHazard[];
  timeLimit: number;
}

const RALLY_POINTS: Array<[number, number, number, number]> = [
  [18, -14, 4, 14],
  [-24, -18, 6, 18],
  [-30, 14, 8, 22],
  [24, 17, 4, 16],
  [0, -21, 10, 24],
  [33, -3, 6, 18],
];

const RECON_POINTS: Array<[number, number, number, number]> = [
  [-28, -16, 6, 20],
  [26, -15, 6, 20],
  [30, 15, 6, 20],
  [-25, 16, 6, 20],
  [2, -20, 8, 24],
];

const STORM_POINTS: Array<[number, number, number, number]> = [
  [22, -16, 4, 16],
  [-26, -15, 6, 18],
  [-22, 18, 6, 18],
  [28, 14, 4, 16],
  [0, 20, 8, 22],
  [0, -20, 8, 22],
];

export function generateArena(mode: GameMode): GeneratedArena {
  if (mode === 'free') {
    return { targets: [], pickups: [], hazards: [], timeLimit: 0 };
  }

  if (mode === 'rally') {
    return {
      targets: RALLY_POINTS.map(([x, y, minAlt, maxAlt], idx) => ({
        id: idx + 1,
        x,
        y,
        minAlt,
        maxAlt,
        radius: 4.5,
        collected: false,
        kind: 'ring',
      })),
      pickups: [
        { id: 1, x: -10, y: 0, active: true },
        { id: 2, x: 14, y: 8, active: true },
      ],
      hazards: [],
      timeLimit: 75,
    };
  }

  if (mode === 'recon') {
    return {
      targets: RECON_POINTS.map(([x, y, minAlt, maxAlt], idx) => ({
        id: idx + 1,
        x,
        y,
        minAlt,
        maxAlt,
        radius: 5.5,
        collected: false,
        kind: 'recon',
      })),
      pickups: [
        { id: 1, x: 0, y: 12, active: true },
        { id: 2, x: -12, y: -6, active: true },
      ],
      hazards: [
        { id: 1, x: 12, y: 0, vx: 0.03, vy: 0.04, radius: 5.5 },
      ],
      timeLimit: 90,
    };
  }

  // Storm Slalom
  return {
    targets: STORM_POINTS.map(([x, y, minAlt, maxAlt], idx) => ({
      id: idx + 1,
      x,
      y,
      minAlt,
      maxAlt,
      radius: 4.5,
      collected: false,
      kind: 'ring',
    })),
    pickups: [
      { id: 1, x: -14, y: 4, active: true },
      { id: 2, x: 16, y: -4, active: true },
      { id: 3, x: 0, y: 10, active: true },
    ],
    hazards: [
      { id: 1, x: -16, y: -8, vx: 0.06, vy: 0.045, radius: 6.2 },
      { id: 2, x: 18, y: 8, vx: -0.055, vy: -0.05, radius: 6.2 },
      { id: 3, x: 4, y: -12, vx: 0.045, vy: -0.055, radius: 5.6 },
    ],
    timeLimit: 90,
  };
}
