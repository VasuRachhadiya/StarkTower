import type { FloorNumber, LiftBankDef, LiftBankId } from '../types/tower';

export const FLOOR_HEIGHT = 3.6;
export const SLAB_THICKNESS = 0.28;
export const TOTAL_ABOVE_FLOORS = 93;
export const BASEMENT_FLOORS: FloorNumber[] = [-3, -2, -1];

/** Ordered bottom-to-top list of every valid visitable floor (96 total, no floor 0). */
export const ALL_FLOORS: FloorNumber[] = [
  -3, -2, -1,
  ...Array.from({ length: TOTAL_ABOVE_FLOORS }, (_, i) => i + 1),
];

export const TOWER_APEX_Y = TOTAL_ABOVE_FLOORS * FLOOR_HEIGHT; // 334.8 m
export const SPIRE_TOP_Y = 362; // ~1,188 ft visual crown apex

/** Floor slab top world Y coordinate. */
export function getFloorY(floor: FloorNumber): number {
  if (floor < 0) return floor * FLOOR_HEIGHT; // -3 -> -10.8, -2 -> -7.2, -1 -> -3.6
  return (floor - 1) * FLOOR_HEIGHT; // 1 -> 0, 2 -> 3.6, 80 -> 284.4, 93 -> 331.2
}

/** Convert continuous Y coordinate back to nearest valid floor number. */
export function getFloorFromY(y: number): FloorNumber {
  if (y < -1.8) {
    const raw = Math.round(y / FLOOR_HEIGHT);
    return Math.max(-3, Math.min(-1, raw)) as FloorNumber;
  }
  const raw = Math.round(y / FLOOR_HEIGHT) + 1;
  return Math.max(1, Math.min(93, raw)) as FloorNumber;
}

export function formatFloorCode(floor: FloorNumber): string {
  if (floor < 0) return `B${Math.abs(floor)}`;
  return `F${String(floor).padStart(2, '0')}`;
}

export function getNextFloorUp(floor: FloorNumber): FloorNumber {
  if (floor === -1) return 1;
  return Math.min(93, floor + 1);
}

export function getNextFloorDown(floor: FloorNumber): FloorNumber {
  if (floor === 1) return -1;
  return Math.max(-3, floor - 1);
}

export interface FloorFootprint {
  width: number;
  depth: number;
  offsetX: number;
  offsetZ: number;
  /** Subtle chamfer cut size for neo-futuristic corners */
  chamfer: number;
}

/** Iconic Stark Tower / MetLife 200 Park Ave octagonal massing & sweeping asymmetrical crown. */
export function getFloorFootprint(floor: FloorNumber): FloorFootprint {
  if (floor < 0) {
    return { width: 56, depth: 44, offsetX: 0, offsetZ: 0, chamfer: 0.8 };
  }
  if (floor <= 5) {
    return { width: 54, depth: 42, offsetX: 0, offsetZ: 0, chamfer: 1.4 };
  }
  if (floor <= 35) {
    return { width: 46, depth: 34, offsetX: 0, offsetZ: 0, chamfer: 2.0 };
  }
  if (floor <= 55) {
    return { width: 42, depth: 31, offsetX: -0.4, offsetZ: -0.3, chamfer: 2.2 };
  }
  if (floor <= 75) {
    const t = (floor - 56) / 19;
    return {
      width: 37 - 2.2 * t,
      depth: 28 - 1.6 * t,
      offsetX: -0.8 - 0.3 * t,
      offsetZ: -0.5,
      chamfer: 2.4,
    };
  }
  if (floor <= 79) {
    return { width: 33, depth: 26, offsetX: -1.0, offsetZ: -0.6, chamfer: 2.6 };
  }
  if (floor <= 81) {
    return { width: 30, depth: 24, offsetX: -1.0, offsetZ: -0.6, chamfer: 2.6 };
  }
  // Upper asymmetrical sloped spire taper (F82 -> F93)
  const t = (floor - 82) / 11;
  return {
    width: 28 - 10.5 * t,
    depth: 22 - 7.5 * t,
    offsetX: -1.0 - 2.4 * t,
    offsetZ: -0.6 - 1.2 * t,
    chamfer: 2.2,
  };
}

/** Cantilevered Landing Pad geometry mounted at Floor 80 (+Z front facade). */
export const LANDING_PAD = {
  floor: 80,
  y: getFloorY(80), // 284.4 m
  width: 19,
  depth: 24,
  centerX: -1.0,
  centerZ: 23.0, // attaches at z = 11 (front of F80), cantilevers out to z = 35
  deckThickness: 0.72,
};

/** Shared central transit core bounds — safe across EVERY floor footprint including F93. */
export const CORE_BOUNDS = {
  minX: -8.2,
  maxX: 7.4,
  minZ: -4.8,
  maxZ: 4.0,
};

/** 3 fire-rated concrete emergency core stairwells spanning B3–F93. */
export const STAIRWELLS = [
  { id: 'A', label: 'STAIR A • WEST CORE', x: -7.1, z: 0.0, facing: -1 as const },
  { id: 'B', label: 'STAIR B • NORTH CORE', x: 1.8, z: -3.7, facing: -1 as const },
  { id: 'C', label: 'STAIR C • SOUTH-WEST', x: -5.4, z: -3.7, facing: -1 as const },
];

/** Exact specifications for all 5 workable lift banks inside the central core. */
export const LIFT_BANKS: Record<LiftBankId, LiftBankDef> = {
  public: {
    id: 'public',
    name: 'Public & Corporate Lifts',
    shortLabel: 'PUBLIC 1–55',
    description: 'High-speed main lobby banks capped at Floor 55 (Corporate Clearance).',
    color: '#38bdf8',
    minFloor: 1,
    maxFloor: 55,
    allowedFloors: Array.from({ length: 55 }, (_, i) => i + 1),
    speedMetersPerSec: 26,
    carWidth: 1.85,
    carHeight: 2.75,
    carDepth: 1.9,
    maxCapacity: 12,
    cars: [
      { x: -4.8, z: 2.35, facing: 1 },
      { x: -2.6, z: 2.35, facing: 1 },
      { x: -0.4, z: 2.35, facing: 1 },
    ],
  },
  restricted: {
    id: 'restricted',
    name: 'Restricted R&D & Executive Lifts',
    shortLabel: 'R&D 56–78',
    description: 'Biometric transfer bank accessed from Floor 55/56 security checkpoints.',
    color: '#a855f7',
    minFloor: 55,
    maxFloor: 78,
    allowedFloors: Array.from({ length: 24 }, (_, i) => i + 55),
    speedMetersPerSec: 24,
    carWidth: 1.9,
    carHeight: 2.75,
    carDepth: 1.9,
    maxCapacity: 10,
    cars: [
      { x: 2.1, z: 2.35, facing: 1 },
      { x: 4.3, z: 2.35, facing: 1 },
    ],
  },
  express: {
    id: 'express',
    name: 'Private Express Penthouse Lift',
    shortLabel: 'EXPRESS 79–93',
    description: 'Nonstop private shaft: Hidden Rear Garage (F01) ↔ Workshop (F79) & Avengers Quarters.',
    color: '#f59e0b',
    minFloor: 1,
    maxFloor: 93,
    allowedFloors: [1, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93],
    speedMetersPerSec: 44,
    carWidth: 2.2,
    carHeight: 2.9,
    carDepth: 2.1,
    maxCapacity: 8,
    cars: [{ x: -2.9, z: -1.9, facing: -1 }],
  },
  freight: {
    id: 'freight',
    name: 'Heavy-Duty Freight & Luggage Lift',
    shortLabel: 'FREIGHT B3–93',
    description: 'Oversized industrial double-door lift for crates, vehicles, armor cases & luggage.',
    color: '#eab308',
    minFloor: -3,
    maxFloor: 93,
    allowedFloors: ALL_FLOORS,
    speedMetersPerSec: 18,
    carWidth: 3.3,
    carHeight: 3.15,
    carDepth: 3.1,
    maxCapacity: 24,
    freight: true,
    cars: [{ x: 4.9, z: -1.55, facing: -1 }],
  },
  security: {
    id: 'security',
    name: 'Glass Tactical Security Lift',
    shortLabel: 'GLASS SEC 50–93',
    description: 'Transparent cyan-lit atrium lift gliding visibly along the east core facade.',
    color: '#22d3ee',
    minFloor: 50,
    maxFloor: 93,
    allowedFloors: Array.from({ length: 44 }, (_, i) => i + 50),
    speedMetersPerSec: 28,
    carWidth: 2.0,
    carHeight: 2.9,
    carDepth: 2.0,
    maxCapacity: 8,
    glass: true,
    cars: [{ x: 7.45, z: 0.4, facing: 'east' }],
  },
};

export const LIFT_BANK_ORDER: LiftBankId[] = ['public', 'restricted', 'express', 'freight', 'security'];

export function getZoneLabel(zone: string): string {
  const labels: Record<string, string> = {
    basement: 'Sub-Levels (B3–B1)',
    lobby: 'Lobby & Hidden Garage',
    corporate: 'Corporate HQ (F02–F25)',
    tech: 'Software & OS Eng (F26–F43)',
    data: 'Data Center & Repair (F44–F55)',
    research: 'Restricted R&D Labs (F56–F75)',
    executive: 'Executive Wing (F76–F78)',
    workshop: 'Private Workshop (F79)',
    penthouse: 'Penthouse & Pad (F80–F81)',
    avengers: 'Avengers Living & Labs (F82–F92)',
    apex: 'Spire Apex & AI Core (F93)',
  };
  return labels[zone] ?? zone;
}
