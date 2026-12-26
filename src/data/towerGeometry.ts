import type { FloorNumber, LiftBankDef, LiftBankId } from '../types/tower';

/** Massive realistic skyscraper scale: 4.6 m (~15 ft) floor-to-floor, 427.8 m roof (~1,403 ft)! */
export const FLOOR_HEIGHT = 4.6;
export const SLAB_THICKNESS = 0.34;
export const TOTAL_ABOVE_FLOORS = 93;
export const BASEMENT_FLOORS: FloorNumber[] = [-3, -2, -1];

/** Ordered bottom-to-top list of every valid visitable floor (96 total, no floor 0). */
export const ALL_FLOORS: FloorNumber[] = [
  -3, -2, -1,
  ...Array.from({ length: TOTAL_ABOVE_FLOORS }, (_, i) => i + 1),
];

export const TOWER_APEX_Y = TOTAL_ABOVE_FLOORS * FLOOR_HEIGHT; // 427.8 m
export const SPIRE_TOP_Y = 472; // ~1,548 ft soaring Stark Tower apex spire

/** Floor slab top world Y coordinate. */
export function getFloorY(floor: FloorNumber): number {
  if (floor < 0) return floor * FLOOR_HEIGHT; // -3 -> -13.8, -2 -> -9.2, -1 -> -4.6
  return (floor - 1) * FLOOR_HEIGHT; // 1 -> 0, 80 -> 363.4, 93 -> 423.2
}

/** Convert continuous Y coordinate back to nearest valid floor number. */
export function getFloorFromY(y: number): FloorNumber {
  if (y < -FLOOR_HEIGHT * 0.5) {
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
  /** Plan shape: lower tower = MetLife chamfered elongated oval-octagon; upper tower = Stark half-oval crescent! */
  shape: 'metlife_oval' | 'half_oval';
  chamfer: number;
}

/**
 * REAL STARK TOWER PROPORTIONS (Half-Oval / Crescent Upper Tower on Elongated MetLife Base):
 * Much larger, grander, realistic interior & exterior floor space across ALL 96 levels!
 */
export function getFloorFootprint(floor: FloorNumber): FloorFootprint {
  if (floor < 0) {
    return { width: 88, depth: 54, offsetX: 0, offsetZ: 0, shape: 'metlife_oval', chamfer: 10 };
  }
  if (floor <= 5) {
    return { width: 86, depth: 52, offsetX: 0, offsetZ: 0, shape: 'metlife_oval', chamfer: 11 };
  }
  if (floor <= 58) {
    return { width: 82, depth: 48, offsetX: 0, offsetZ: 0, shape: 'metlife_oval', chamfer: 12 };
  }
  if (floor <= 75) {
    const t = (floor - 59) / 16;
    return {
      width: 72 - 10 * t,
      depth: 45 - 5 * t,
      offsetX: -1.0 * t,
      offsetZ: -0.5,
      shape: 'half_oval',
      chamfer: 8,
    };
  }
  if (floor <= 79) {
    return { width: 60, depth: 39, offsetX: -1.2, offsetZ: -0.6, shape: 'half_oval', chamfer: 7 };
  }
  if (floor <= 81) {
    return { width: 56, depth: 38, offsetX: -1.2, offsetZ: -0.6, shape: 'half_oval', chamfer: 7 };
  }
  // Sweeping spacious Avengers Living Quarters & Spire Apex (even F93 is a huge 38×28 m half-oval!)
  const t = (floor - 82) / 11;
  return {
    width: 52 - 14 * t,
    depth: 36 - 8 * t,
    offsetX: -1.5 - 2.5 * t,
    offsetZ: -0.8 - 1.5 * t,
    shape: 'half_oval',
    chamfer: 6,
  };
}

/**
 * Helper: Build a real Three.js Shape in XZ mapped to XY (extruded along Z then rotated -PI/2 around X)
 * so floor plates AND outer curtain wall match the EXACT iconic Stark Tower half-oval / crescent!
 */
export function buildFloorPlanPoints(fp: FloorFootprint, segments = 24): Array<[number, number]> {
  const hw = fp.width / 2;
  const hd = fp.depth / 2;
  const pts: Array<[number, number]> = [];

  if (fp.shape === 'metlife_oval') {
    // Elongated MetLife / 200 Park Ave chamfered octagonal-oval silhouette (wide east-west!)
    const c = Math.min(fp.chamfer, hw * 0.35, hd * 0.45);
    pts.push(
      [-hw + c, -hd],
      [hw - c, -hd],
      [hw, -hd + c * 0.8],
      [hw, hd - c * 0.8],
      [hw - c, hd],
      [-hw + c, hd],
      [-hw, hd - c * 0.8],
      [-hw, -hd + c * 0.8],
    );
    return pts;
  }

  // Iconic STARK TOWER HALF-OVAL (D-shaped crescent):
  // Straight/sleek armored back spine along north (-Z), sweeping convex glass half-oval arc facing south (+Z)!
  pts.push([-hw, -hd]);
  pts.push([hw, -hd]);
  // Slight side straight run before sweeping crescent curve
  const straightEnd = -hd * 0.2;
  pts.push([hw, straightEnd]);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments; // 0 (right +hw) -> 1 (left -hw)
    const angle = t * Math.PI; // 0 -> PI sweeping forward toward +Z
    const x = Math.cos(angle) * hw;
    const z = straightEnd + Math.sin(angle) * (hd - straightEnd);
    pts.push([x, z]);
  }
  pts.push([-hw, straightEnd]);
  return pts;
}

/** Cantilevered Landing Pad apron at Floor 80 projecting dramatically from the half-oval front arc! */
export const LANDING_PAD = {
  floor: 80,
  y: getFloorY(80), // 363.4 m
  width: 28,
  depth: 30,
  centerX: -1.2,
  centerZ: 30.5, // attaches seamlessly into front arc (~z = +16..+18) and cantilevers outward to +45.5!
  deckThickness: 0.95,
};

/** Spacious Central Transit Core safely inside EVERY floor including F93 (38×28 m). */
export const CORE_BOUNDS = {
  minX: -11.5,
  maxX: 10.5,
  minZ: -7.5,
  maxZ: 5.5,
};

/** 3 fire-rated concrete emergency core stairwells spanning B3–F93. */
export const STAIRWELLS = [
  { id: 'A', label: 'STAIR A • WEST CORE', x: -10.5, z: -1.0, facing: -1 as const },
  { id: 'B', label: 'STAIR B • NORTH CORE', x: 2.2, z: -5.5, facing: -1 as const },
  { id: 'C', label: 'STAIR C • SOUTH-WEST', x: -6.8, z: -5.5, facing: -1 as const },
];

/** Exact specs for all 5 workable spacious walk-in elevator banks. */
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
    speedMetersPerSec: 34,
    carWidth: 2.6,
    carHeight: 3.5,
    carDepth: 2.6,
    maxCapacity: 14,
    cars: [
      { x: -6.4, z: 3.0, facing: 1 },
      { x: -3.4, z: 3.0, facing: 1 },
      { x: -0.4, z: 3.0, facing: 1 },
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
    speedMetersPerSec: 32,
    carWidth: 2.7,
    carHeight: 3.5,
    carDepth: 2.6,
    maxCapacity: 12,
    cars: [
      { x: 3.0, z: 3.0, facing: 1 },
      { x: 6.1, z: 3.0, facing: 1 },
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
    speedMetersPerSec: 56,
    carWidth: 3.0,
    carHeight: 3.6,
    carDepth: 2.9,
    maxCapacity: 10,
    cars: [{ x: -3.2, z: -3.0, facing: -1 }],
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
    speedMetersPerSec: 24,
    carWidth: 4.2,
    carHeight: 3.8,
    carDepth: 3.8,
    maxCapacity: 28,
    freight: true,
    cars: [{ x: 6.8, z: -2.8, facing: -1 }],
  },
  security: {
    id: 'security',
    name: 'Glass Tactical Security Lift',
    shortLabel: 'GLASS SEC 50–93',
    description: 'Panoramic transparent cyan-lit atrium lift gliding visibly along the east core.',
    color: '#22d3ee',
    minFloor: 50,
    maxFloor: 93,
    allowedFloors: Array.from({ length: 44 }, (_, i) => i + 50),
    speedMetersPerSec: 36,
    carWidth: 2.8,
    carHeight: 3.6,
    carDepth: 2.8,
    maxCapacity: 10,
    glass: true,
    cars: [{ x: 10.6, z: 0.4, facing: 'east' }],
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
