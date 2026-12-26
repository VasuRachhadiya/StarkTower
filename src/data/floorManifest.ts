import {
  ALL_FLOORS,
  FLOOR_HEIGHT,
  formatFloorCode,
  getFloorFootprint,
  getFloorY,
  getNextFloorDown,
  getNextFloorUp,
  LIFT_BANK_ORDER,
  LIFT_BANKS,
} from './towerGeometry';
import type {
  DoorSpec,
  DoorStyle,
  FloorArchetype,
  FloorDef,
  FloorNumber,
  LiftBankId,
  NpcActivity,
  NpcSpec,
  ZoneId,
} from '../types/tower';

const SKINS = ['#f2d2b6', '#e0ac85', '#c68c64', '#9c6644', '#6d442b', '#f6dfd0'];
const HAIRS = ['#1e1b18', '#3c2a1e', '#5e4028', '#8a6842', '#262626', '#6b2a1c'];
const CORP_SUITS = ['#1e293b', '#0f172a', '#1e3a5f', '#334155', '#0c4a6e', '#27272a'];
const TECH_SUITS = ['#0284c7', '#0f766e', '#334155', '#4f46e5', '#1e293b', '#0369a1'];
const LAB_COATS = ['#e2e8f0', '#f1f5f9', '#cbd5e1', '#e0f2fe'];

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

function makeRoomDoor(
  floor: FloorNumber,
  idSuffix: string,
  roomName: string,
  label: string,
  style: DoorStyle,
  position: [number, number, number],
  axis: 'x' | 'z',
  insideOffset: [number, number, number],
  outsideOffset: [number, number, number],
  extra: Partial<DoorSpec> = {},
): DoorSpec {
  const [dx, dy, dz] = position;
  return {
    id: `${formatFloorCode(floor)}-${idSuffix}`,
    floor,
    label,
    roomName,
    style,
    position,
    axis,
    width: extra.width ?? (style === 'freight' || style === 'blast' ? 2.6 : 1.6),
    height: extra.height ?? 2.65,
    openDir: extra.openDir ?? 1,
    insideCameraPos: [dx + insideOffset[0], dy + insideOffset[1], dz + insideOffset[2]],
    insideTarget: [dx + insideOffset[0] * 1.45, dy + 1.35, dz + insideOffset[2] * 1.45],
    outsideCameraPos: [dx + outsideOffset[0], dy + outsideOffset[1], dz + outsideOffset[2]],
    outsideTarget: [dx, dy + 1.35, dz],
    restricted: extra.restricted,
    stairTargetFloor: extra.stairTargetFloor,
    accent: extra.accent,
  };
}

function makeNpc(
  floor: FloorNumber,
  idx: number,
  name: string,
  role: string,
  activity: NpcActivity,
  position: [number, number, number],
  suitPool: string[],
  extra: Partial<NpcSpec> = {},
): NpcSpec {
  const seed = floor * 31 + idx * 17;
  return {
    id: `${formatFloorCode(floor)}-npc-${idx}`,
    name,
    role,
    activity,
    position,
    rotationY: extra.rotationY ?? ((seed % 6) - 3) * 0.5,
    patrolTo: extra.patrolTo,
    suitColor: extra.suitColor ?? pick(suitPool, seed),
    skinColor: extra.skinColor ?? pick(SKINS, seed + 3),
    hairColor: extra.hairColor ?? pick(HAIRS, seed + 7),
    isHero: extra.isHero,
    heroTag: extra.heroTag,
  };
}

const CORP_DEPTS = [
  'Finance & Treasury',
  'Global Accounting',
  'Human Resources',
  'Brand & Marketing',
  'Corporate Communications',
  'Legal & IP Counsel',
  'Patents & Licensing',
  'Executive Operations',
  'Procurement & Logistics',
  'Investor Relations',
];

const MEETING_NAMES = [
  'Global Summit Boardroom',
  'Holographic Strategy Suite',
  'Clean Energy Briefing Room',
  'Stark Expo Keynote Theater',
  'Press & Media Auditorium',
  'Board of Directors Hall',
  'Client Innovation Lounge',
  'Quarterly Review Amphitheater',
  'Partner Negotiations Suite',
  'Town Hall & All-Hands Deck',
];

const WEBDEV_NAMES = [
  'Stark Cloud Platform Team',
  'Frontend Experience Studio',
  'Design Systems & UI/UX Lab',
  'WebGL & 3D Visualization Team',
  'API Gateway & GraphQL Squad',
  'Mobile & Cross-Platform Squad',
  'Realtime Telemetry Dashboard Team',
  'Commerce & StarkStore Engineering',
  'QA Automation & CI/CD Hub',
  'DevOps & Edge Deployment War Room',
];

const OS_NAMES = [
  'StarkOS Kernel Architecture Lab',
  'Neural UI & Holographic Shell',
  'Edge Runtime & Compiler Team',
  'Security Hypervisor Engineering',
  'Jarvis Voice & NLP Interface',
  'Arc-Grid Embedded OS Team',
  'Hardware-in-the-Loop Validation',
  'Distributed Systems War Room',
];

const DATA_NAMES = [
  'Cold-Aisle Rack Farm Alpha',
  'Neural Training Cluster Bravo',
  'Fiber-Optic Core Routing Deck',
  'Encrypted Vault Storage Tier',
  'Liquid-Cooled Compute Bay',
  'Quantum Telemetry Matrix',
];

const REPAIR_NAMES = [
  'Drone & UAV Calibration Bay',
  'Power Electronics Diagnostics',
  'Robotics Actuator Repair Shop',
  'Micro-Soldering & PCB Lab',
  'Building HVAC & Structural Control',
  'Spare Parts & Telemetry Depot',
];

const STUDENT_RD_NAMES = [
  'MIT Clean Energy Fellows',
  'Bionic Prosthetics Research Lab',
  'Sustainable Battery Chemistry Lab',
  'Student Robotics Innovation Hub',
  'Autonomous Mobility Research Lab',
  'Medical Imaging Intern Studio',
  'Open-Source AI Safety Cohort',
  'Nanotech Coatings Discovery Lab',
];

const PROTO_RD_NAMES = [
  'Repulsor Aero-Dynamics Lab',
  'Holographic CAD Projection Deck',
  'Carbon-Graphene Composites Lab',
  'Adaptive Smart-Materials Lab',
  'Laser Optics & Photonics Suite',
  'AI Simulation & Digital Twin Bay',
  'Experimental Propulsion Test Rig',
];

const SHIELD_RD_NAMES = [
  'Classified Bio-Research Wing A',
  'Containment Analysis Chamber',
  'Encrypted S.H.I.E.L.D. Contract Lab',
  'Pathogen Screening & Diagnostics',
  'Zero-Trust Signal Intelligence Lab',
];

function getAllowedLifts(floor: FloorNumber): LiftBankId[] {
  return LIFT_BANK_ORDER.filter((id) => LIFT_BANKS[id].allowedFloors.includes(floor));
}

function buildFloor(floor: FloorNumber): FloorDef {
  const code = formatFloorCode(floor);
  const fp = getFloorFootprint(floor);
  const halfW = fp.width / 2;
  const halfD = fp.depth / 2;
  const upFloor = getNextFloorUp(floor);
  const downFloor = getNextFloorDown(floor);

  // Common clickable core stairwell door on every floor
  const baseStairDoor: DoorSpec = makeRoomDoor(
    floor,
    'stair-a',
    `Stairwell A (→ ${formatFloorCode(upFloor)} / ${formatFloorCode(downFloor)})`,
    `STAIR A • ${code}`,
    'stairwell',
    [-10.5, 0, 1.8],
    'x',
    [0, 1.9, -2.5],
    [0, 1.9, 4.2],
    { stairTargetFloor: upFloor, accent: '#f97316', width: 1.65, height: 2.8 },
  );

  // Default template metadata
  let title = `Floor ${floor}`;
  let department = 'Stark Industries';
  let zone: ZoneId = 'corporate';
  let archetype: FloorArchetype = 'corporate_office';
  let securityLevel: 0 | 1 | 2 | 3 = 1;
  let accentColor = '#38bdf8';
  let floorColor = '#1e293b';
  let ceilingColor = '#0f172a';
  let windowGlowColor = '#bae6fd';
  let windowGlowIntensity = 0.55;
  let description = '';
  let keywords: string[] = [];
  let linkedFloors: FloorNumber[] | undefined;
  let doors: DoorSpec[] = [baseStairDoor];
  let npcs: NpcSpec[] = [];

  if (floor === -3) {
    title = 'Arc Reactor & Power Core';
    department = 'Sub-Level Power Generation';
    zone = 'basement';
    archetype = 'arc_reactor';
    securityLevel = 3;
    accentColor = '#22d3ee';
    floorColor = '#0f172a';
    ceilingColor = '#020617';
    windowGlowColor = '#00e5ff';
    windowGlowIntensity = 1.6;
    description = 'Self-sustaining cyan Arc Reactor chamber powering the entire tower off the Manhattan grid.';
    keywords = ['arc reactor', 'power core', 'basement', 'energy', 'b3', 'cooling'];
    doors.push(
      makeRoomDoor(floor, 'reactor-chamber', 'Arc Reactor Core Chamber', 'REACTOR CORE', 'blast', [0, 0, 6.2], 'x', [0, 1.9, 6.5], [0, 1.9, -2.5], { accent: '#00e5ff', restricted: true, width: 2.8 }),
      makeRoomDoor(floor, 'control-bay', 'Power Telemetry Deck', 'TELEMETRY', 'glass', [-14, 0, 8], 'z', [-4.5, 1.6, 0], [3.8, 1.6, 0], { accent: '#38bdf8' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Dr. A. Morales', 'Reactor Physicist', 'research', [-6, 0, 11], LAB_COATS),
      makeNpc(floor, 1, 'K. Patel', 'Grid Telemetry Tech', 'typing', [9, 0, 12], TECH_SUITS),
      makeNpc(floor, 2, 'M. Chen', 'Coolant Engineer', 'repair', [-13, 0, 14], TECH_SUITS),
    ];
  } else if (floor === -2) {
    title = 'Underground Car Parking & Heavy Loading Bay';
    department = 'Logistics & Fleet';
    zone = 'basement';
    archetype = 'underground_parking';
    securityLevel = 1;
    accentColor = '#f59e0b';
    floorColor = '#334155';
    ceilingColor = '#1e293b';
    windowGlowColor = '#fde68a';
    windowGlowIntensity = 0.45;
    description = 'Multi-lane subterranean parking with Audi R8 supercar bays, EV chargers, and heavy freight loading docks.';
    keywords = ['parking', 'garage', 'loading bay', 'audi', 'car', 'b2', 'freight', 'luggage lift'];
    doors.push(
      makeRoomDoor(floor, 'supercar-bay', 'Supercar & EV Charging Bay', 'EV GARAGE', 'blast', [-13, 0, 7], 'x', [0, 1.9, 7], [0, 1.9, -3.5], { accent: '#f59e0b', width: 3.0 }),
      makeRoomDoor(floor, 'loading-dock', 'Heavy Freight Loading Dock', 'LOADING DOCK', 'freight', [12, 0, -5], 'x', [0, 2.0, -7], [0, 2.0, 3.8], { accent: '#eab308', width: 3.0 }),
    );
    npcs = [
      makeNpc(floor, 0, 'R. Gomez', 'Dock Supervisor', 'patrol', [11, 0, -10], CORP_SUITS, { patrolTo: [17, 0, -10] }),
      makeNpc(floor, 1, 'T. Briggs', 'Fleet Valet', 'walking', [-13, 0, 11], TECH_SUITS, { patrolTo: [-6, 0, 14] }),
    ];
  } else if (floor === -1) {
    title = 'Store Rooms, Vaults & Utility Plant';
    department = 'Facilities & Infrastructure';
    zone = 'basement';
    archetype = 'utility_vault';
    securityLevel = 2;
    accentColor = '#eab308';
    floorColor = '#2d3748';
    ceilingColor = '#111827';
    windowGlowColor = '#cbd5e1';
    windowGlowIntensity = 0.4;
    description = 'High-density storage shelving, spare parts vaults, HVAC air handlers, and backup transformers.';
    keywords = ['store room', 'storage', 'utility', 'vault', 'hvac', 'transformer', 'b1', 'spare parts'];
    doors.push(
      makeRoomDoor(floor, 'parts-vault', 'Spare Parts Store Room', 'STORE ROOM', 'freight', [-14, 0, 6], 'x', [0, 1.75, 6.5], [0, 1.75, -3.5], { accent: '#eab308' }),
      makeRoomDoor(floor, 'hvac-plant', 'HVAC & Transformer Plant', 'UTILITY PLANT', 'blast', [13, 0, 6], 'x', [0, 1.75, 6.5], [0, 1.75, -3.5], { accent: '#f97316' }),
    );
    npcs = [
      makeNpc(floor, 0, 'D. Novak', 'Inventory Lead', 'repair', [-13, 0, 11], TECH_SUITS),
      makeNpc(floor, 1, 'S. Iyer', 'HVAC Technician', 'observing', [13, 0, 12], TECH_SUITS),
    ];
  } else if (floor === 1) {
    title = 'Main Public Lobby & Hidden Private Garage';
    department = 'Grand Atrium • Park Ave Entrance';
    zone = 'lobby';
    archetype = 'lobby_garage';
    securityLevel = 0;
    accentColor = '#38bdf8';
    floorColor = '#cbd5e1';
    ceilingColor = '#0f172a';
    windowGlowColor = '#e0f2fe';
    windowGlowIntensity = 0.9;
    description = 'Double-height marble atrium with Stark Expo sculpture in front, and Tony Stark’s concealed private Avengers garage behind rear blast doors.';
    keywords = ['lobby', 'entrance', 'reception', 'atrium', 'hidden garage', 'private garage', 'park avenue', 'f01', 'express lift'];
    linkedFloors = [2];
    doors.push(
      makeRoomDoor(floor, 'main-entrance', 'Main Lobby Atrium (Park Ave)', 'MAIN ENTRANCE', 'sliding_glass', [0, 0, halfD - 0.5], 'x', [0, 2.2, -9.5], [0, 2.6, 13.0], { accent: '#38bdf8', width: 4.0, height: 3.1 }),
      makeRoomDoor(floor, 'reception-desk', 'Lobby Reception & Security', 'RECEPTION', 'glass', [11, 0, 10], 'z', [4.5, 1.7, 0], [-4.0, 1.7, 0], { accent: '#22d3ee' }),
      makeRoomDoor(floor, 'private-garage', 'Hidden Private Avengers Garage', 'PRIVATE GARAGE', 'blast', [0, 0, -6.2], 'x', [0, 2.0, -7.8], [0, 2.0, 4.2], { accent: '#f59e0b', restricted: true, width: 3.4, height: 2.9 }),
    );
    npcs = [
      makeNpc(floor, 0, 'H. Hogan', 'Head of Security', 'patrol', [-11, 0, 12], ['#1e293b'], { patrolTo: [11, 0, 12] }),
      makeNpc(floor, 1, 'L. Carter', 'Lead Receptionist', 'typing', [0, 0, 11.5], ['#0284c7']),
      makeNpc(floor, 2, 'Guest Visitor', 'Stark Expo Guest', 'walking', [-6, 0, 16], CORP_SUITS, { patrolTo: [6, 0, 16] }),
      makeNpc(floor, 3, 'Security Officer', 'Lobby Patrol', 'patrol', [15, 0, 6], ['#0f172a'], { patrolTo: [15, 0, 14] }),
      makeNpc(floor, 4, 'Fleet Mechanic', 'Private Garage Tech', 'repair', [5, 0, -13], TECH_SUITS),
    ];
  } else if (floor >= 2 && floor <= 3) {
    title = `Staff Car Parking Deck ${floor - 1}`;
    department = 'Tower Mobility & Parking';
    zone = 'corporate';
    archetype = 'parking_deck';
    securityLevel = 1;
    accentColor = '#60a5fa';
    floorColor = '#3b4252';
    ceilingColor = '#1e293b';
    windowGlowColor = '#fde68a';
    windowGlowIntensity = 0.42;
    description = 'Structured upper-podium employee parking deck with marked lanes, EV chargers, and direct core lift access.';
    keywords = ['parking', 'car', 'staff parking', 'garage', 'ev'];
    doors.push(
      makeRoomDoor(floor, 'east-parking', 'East Parking Wing', 'EAST BAY', 'blast', [12, 0, 5], 'x', [0, 1.8, 7.5], [0, 1.8, -3.5], { accent: '#60a5fa', width: 2.8 }),
      makeRoomDoor(floor, 'west-parking', 'West EV Bay', 'EV BAY', 'blast', [-13, 0, 5], 'x', [0, 1.8, 7.5], [0, 1.8, -3.5], { accent: '#22d3ee', width: 2.8 }),
    );
    npcs = [
      makeNpc(floor, 0, 'Parking Attendant', 'Mobility Staff', 'patrol', [-12, 0, 11], CORP_SUITS, { patrolTo: [12, 0, 11] }),
      makeNpc(floor, 1, 'Employee', 'Commuting', 'walking', [8, 0, -10], CORP_SUITS, { patrolTo: [-8, 0, -10] }),
    ];
  } else if (floor >= 4 && floor <= 5) {
    title = floor === 4 ? 'Corporate Supply & Equipment Store Rooms' : 'Tech Logistics & Archive Store Rooms';
    department = 'Inventory & Distribution';
    zone = 'corporate';
    archetype = 'store_room';
    securityLevel = 1;
    accentColor = '#eab308';
    floorColor = '#334155';
    ceilingColor = '#1e293b';
    windowGlowColor = '#fef3c7';
    windowGlowIntensity = 0.42;
    description = 'Organized shelving aisles, pallet staging, luggage carts, and freight-lift transfer bays.';
    keywords = ['store room', 'storage', 'warehouse', 'archive', 'logistics', 'supplies', 'luggage lift'];
    doors.push(
      makeRoomDoor(floor, 'main-storage', 'Central Supply Vault', 'SUPPLY VAULT', 'freight', [12, 0, 4], 'x', [0, 1.8, 7.2], [0, 1.8, -3.4], { accent: '#eab308' }),
      makeRoomDoor(floor, 'archive-room', 'Hardware Archive Room', 'ARCHIVE', 'wood', [-14, 0, 4], 'x', [0, 1.7, 7.2], [0, 1.7, -3.4], { accent: '#f59e0b' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Supply Clerk', 'Logistics Ops', 'repair', [12, 0, 10], TECH_SUITS),
      makeNpc(floor, 1, 'Archivist', 'Inventory', 'walking', [-11, 0, 11], CORP_SUITS, { patrolTo: [-11, 0, -9] }),
    ];
  } else if (floor >= 6 && floor <= 15) {
    const dept = CORP_DEPTS[floor - 6];
    title = `${dept} Floor`;
    department = 'Stark Industries Corporate HQ';
    zone = 'corporate';
    archetype = 'corporate_office';
    securityLevel = 1;
    accentColor = '#38bdf8';
    floorColor = '#273549';
    ceilingColor = '#111827';
    windowGlowColor = '#fef3c7';
    windowGlowIntensity = 0.58;
    description = `Modern glass-walled corporate floor housing ${dept} teams, executive cabins, reception, and break lounge.`;
    keywords = ['office', 'corporate', dept.toLowerCase(), 'finance', 'hr', 'marketing', 'legal'];
    doors.push(
      makeRoomDoor(floor, 'director-cabin', `${dept} Director Office`, 'DIRECTOR', 'glass', [-14, 0, 5.5], 'x', [0, 1.7, 6.2], [0, 1.7, -3.5], { accent: '#38bdf8' }),
      makeRoomDoor(floor, 'team-suite', 'Open Workstations Bay', 'OPEN OFFICE', 'glass', [11, 0, 5.5], 'x', [0, 1.7, 6.2], [0, 1.7, -3.5], { accent: '#0ea5e9' }),
      makeRoomDoor(floor, 'break-lounge', 'Coffee & Break Lounge', 'LOUNGE', 'glass', [12, 0, -5.5], 'x', [0, 1.7, -6.2], [0, 1.7, 3.2], { accent: '#34d399' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Dept. Director', 'Leadership', 'meeting', [-14, 0, 10], CORP_SUITS),
      makeNpc(floor, 1, 'Senior Analyst', 'Corporate Staff', 'typing', [10, 0, 10], CORP_SUITS),
      makeNpc(floor, 2, 'Associate', 'Operations', 'typing', [15, 0, 10], CORP_SUITS),
      makeNpc(floor, 3, 'Coordinator', 'Admin', 'lounging', [12, 0, -10], CORP_SUITS),
    ];
  } else if (floor >= 16 && floor <= 25) {
    const mName = MEETING_NAMES[floor - 16];
    title = mName;
    department = 'Meeting & Conference Center';
    zone = 'corporate';
    archetype = 'meeting_conference';
    securityLevel = 1;
    accentColor = '#60a5fa';
    floorColor = '#1f2937';
    ceilingColor = '#0f172a';
    windowGlowColor = '#dbeafe';
    windowGlowIntensity = 0.62;
    description = `Holographic presentation suites, tiered conference seating, and client reception spaces for ${mName}.`;
    keywords = ['meeting', 'conference', 'boardroom', 'auditorium', 'presentation', mName.toLowerCase()];
    doors.push(
      makeRoomDoor(floor, 'main-boardroom', mName, 'BOARDROOM', 'glass', [0, 0, 5.8], 'x', [0, 1.75, 6.4], [0, 1.75, -3.4], { accent: '#60a5fa', width: 2.2 }),
      makeRoomDoor(floor, 'client-suite', 'Client Prep Suite', 'CLIENT SUITE', 'glass', [-14, 0, -5.5], 'x', [0, 1.7, -6.2], [0, 1.7, 3.4], { accent: '#38bdf8' }),
    );
    npcs = [
      makeNpc(floor, 0, 'VP Strategy', 'Presenter', 'meeting', [0, 0, 11.2], CORP_SUITS),
      makeNpc(floor, 1, 'Client Delegate', 'Partner', 'observing', [-3.5, 0, 10.5], CORP_SUITS),
      makeNpc(floor, 2, 'Product Lead', 'Briefing', 'meeting', [3.5, 0, 10.5], CORP_SUITS),
      makeNpc(floor, 3, 'Host', 'Reception', 'walking', [-13, 0, -10], CORP_SUITS, { patrolTo: [-8, 0, -10] }),
    ];
  } else if (floor >= 26 && floor <= 35) {
    const wName = WEBDEV_NAMES[floor - 26];
    title = wName;
    department = 'Web Dev & Software Engineering';
    zone = 'tech';
    archetype = 'web_dev';
    securityLevel = 1;
    accentColor = '#06b6d4';
    floorColor = '#172538';
    ceilingColor = '#0b1220';
    windowGlowColor = '#67e8f9';
    windowGlowIntensity = 0.72;
    description = `Multi-monitor developer pods inspired by OneSoftwareOffice: live code walls, agile scrum boards, UX rooms, and coffee lounge.`;
    keywords = ['web dev', 'software', 'coding', 'developer', 'frontend', 'ui', 'ux', 'onesoftwareoffice', wName.toLowerCase()];
    doors.push(
      makeRoomDoor(floor, 'dev-bay', wName, 'DEV BAY', 'glass', [11, 0, 5.2], 'x', [0, 1.7, 6.2], [0, 1.7, -3.4], { accent: '#06b6d4' }),
      makeRoomDoor(floor, 'ux-pod', 'UI/UX Design & Scrum Pod', 'DESIGN POD', 'glass', [-14, 0, 5.2], 'x', [0, 1.7, 6.2], [0, 1.7, -3.4], { accent: '#a855f7' }),
      makeRoomDoor(floor, 'war-room', 'Release War Room', 'WAR ROOM', 'glass', [-12, 0, -5.5], 'x', [0, 1.7, -6.0], [0, 1.7, 3.4], { accent: '#22d3ee' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Principal Eng', 'Full-Stack Lead', 'typing', [10, 0, 10], TECH_SUITS),
      makeNpc(floor, 1, 'Frontend Dev', '3D UI Specialist', 'typing', [14.5, 0, 10], TECH_SUITS),
      makeNpc(floor, 2, 'Product Designer', 'UX Architect', 'meeting', [-14, 0, 10], TECH_SUITS),
      makeNpc(floor, 3, 'SRE Engineer', 'Deployments', 'walking', [-11, 0, -9], TECH_SUITS, { patrolTo: [8, 0, -9] }),
    ];
  } else if (floor >= 36 && floor <= 43) {
    const oName = OS_NAMES[floor - 36];
    title = oName;
    department = 'OS Build & Core Systems Engineering';
    zone = 'tech';
    archetype = 'os_build';
    securityLevel = 1;
    accentColor = '#10b981';
    floorColor = '#142228';
    ceilingColor = '#090e14';
    windowGlowColor = '#6ee7b7';
    windowGlowIntensity = 0.72;
    description = `Kernel compilation clusters, StarkOS interface labs, hardware-in-the-loop benches, and neural runtime diagnostics.`;
    keywords = ['os build', 'kernel', 'systems', 'starkos', 'compiler', 'firmware', 'ai interface', oName.toLowerCase()];
    doors.push(
      makeRoomDoor(floor, 'kernel-lab', oName, 'OS LAB', 'glass', [-12, 0, 5.0], 'x', [0, 1.7, 6.0], [0, 1.7, -3.4], { accent: '#10b981' }),
      makeRoomDoor(floor, 'hil-bench', 'Hardware-in-the-Loop Bay', 'HIL BAY', 'glass', [11, 0, 5.0], 'x', [0, 1.7, 6.0], [0, 1.7, -3.4], { accent: '#34d399' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Kernel Architect', 'Core Systems', 'typing', [-12, 0, 10], TECH_SUITS),
      makeNpc(floor, 1, 'Firmware Dev', 'StarkOS Build', 'repair', [11, 0, 9.5], TECH_SUITS),
      makeNpc(floor, 2, 'Security Eng', 'Hypervisor', 'typing', [14.5, 0, 9.5], TECH_SUITS),
    ];
  } else if (floor >= 44 && floor <= 49) {
    const dName = DATA_NAMES[floor - 44];
    title = dName;
    department = 'Server Farms & Data Center';
    zone = 'data';
    archetype = 'server_datacenter';
    securityLevel = 1;
    accentColor = '#0ea5e9';
    floorColor = '#0c1624';
    ceilingColor = '#020617';
    windowGlowColor = '#38bdf8';
    windowGlowIntensity = 0.85;
    description = 'Glass-enclosed cold-aisle server farms with blinking telemetry LEDs, fiber-optic cable trays, and liquid cooling loops.';
    keywords = ['server', 'data center', 'compute', 'rack', 'quantum', 'fiber', dName.toLowerCase()];
    doors.push(
      makeRoomDoor(floor, 'cold-aisle', 'Cold-Aisle Server Farm', 'SERVER AISLE', 'glass', [11, 0, 5.0], 'x', [0, 1.7, 6.0], [0, 1.7, -3.4], { accent: '#0ea5e9' }),
      makeRoomDoor(floor, 'noc-deck', 'Network Operations Console', 'NOC DECK', 'glass', [-12, 0, -5.2], 'x', [0, 1.7, -6.0], [0, 1.7, 3.2], { accent: '#22d3ee' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Data Center Tech', 'Rack Maintenance', 'repair', [12, 0, 9.5], TECH_SUITS),
      makeNpc(floor, 1, 'SysAdmin', 'Cooling Ops', 'observing', [-12, 0, -9.5], TECH_SUITS),
    ];
  } else if (floor >= 50 && floor <= 55) {
    const rName = REPAIR_NAMES[floor - 50];
    title = floor === 55 ? `${rName} • Security Checkpoint` : rName;
    department = floor === 55 ? 'Engineering & R&D Transfer Gate' : 'Technical & Hardware Repair';
    zone = 'data';
    archetype = 'hardware_repair';
    securityLevel = 1;
    accentColor = '#f97316';
    floorColor = '#28303b';
    ceilingColor = '#111827';
    windowGlowColor = '#fed7aa';
    windowGlowIntensity = 0.62;
    description = floor === 55
      ? 'Top corporate floor featuring hardware repair bays and the biometric J.A.R.V.I.S. checkpoint into Restricted R&D (F56–78).'
      : 'Electronics diagnostics benches, drone repair cradles, calibration equipment, and building control consoles.';
    keywords = ['repair', 'hardware', 'robotics', 'electronics', 'engineering', 'checkpoint', 'security', rName.toLowerCase()];
    doors.push(
      makeRoomDoor(floor, 'repair-bay', rName, 'REPAIR BAY', 'blast', [-12, 0, 5.0], 'x', [0, 1.7, 6.0], [0, 1.7, -3.4], { accent: '#f97316' }),
      makeRoomDoor(floor, 'diagnostics', 'Diagnostics & Drone Lab', 'DIAGNOSTICS', 'glass', [11, 0, 5.0], 'x', [0, 1.7, 6.0], [0, 1.7, -3.4], { accent: '#eab308' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Robotics Tech', 'Drone Repair', 'repair', [-12, 0, 9.5], TECH_SUITS),
      makeNpc(floor, 1, 'Field Engineer', 'Calibration', 'repair', [11, 0, 9.5], TECH_SUITS),
      makeNpc(floor, 2, 'Checkpoint Guard', 'Biometric Gate', 'patrol', [2.5, 0, 5.5], ['#0f172a'], { patrolTo: [5.5, 0, 5.5] }),
    ];
  } else if (floor >= 56 && floor <= 63) {
    const sName = STUDENT_RD_NAMES[floor - 56];
    title = sName;
    department = 'Public & Student R&D Labs';
    zone = 'research';
    archetype = 'student_rd';
    securityLevel = 2;
    accentColor = '#a855f7';
    floorColor = '#1e2438';
    ceilingColor = '#0f172a';
    windowGlowColor = '#d8b4fe';
    windowGlowIntensity = 0.72;
    description = 'University fellows, interns, and scientists collaborating on clean energy, prosthetics, robotics, and applied science.';
    keywords = ['student', 'research', 'r&d', 'lab', 'science', 'fellow', 'intern', 'clean energy', sName.toLowerCase()];
    doors.push(
      makeRoomDoor(floor, 'student-lab', sName, 'RESEARCH LAB', 'glass', [-11, 0, 4.8], 'x', [0, 1.7, 5.6], [0, 1.7, -3.2], { accent: '#a855f7', restricted: true }),
      makeRoomDoor(floor, 'study-hub', 'Collaboration & Whiteboard Hub', 'STUDY HUB', 'glass', [10, 0, 4.8], 'x', [0, 1.7, 5.6], [0, 1.7, -3.2], { accent: '#c084fc' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Fellow Researcher', 'Student Scientist', 'research', [-11, 0, 9.0], LAB_COATS),
      makeNpc(floor, 1, 'MIT Intern', 'Prototype Builder', 'typing', [-14, 0, 8.8], LAB_COATS),
      makeNpc(floor, 2, 'Lab Mentor', 'Lead Scientist', 'observing', [10, 0, 8.5], LAB_COATS),
      makeNpc(floor, 3, 'Research Student', 'Study Session', 'meeting', [13, 0, 8.5], ['#4c1d95', '#6d28d9']),
    ];
  } else if (floor >= 64 && floor <= 70) {
    const pName = PROTO_RD_NAMES[floor - 64];
    title = pName;
    department = 'AI, Robotics & Materials R&D';
    zone = 'research';
    archetype = 'ai_materials_lab';
    securityLevel = 2;
    accentColor = '#8b5cf6';
    floorColor = '#171d2e';
    ceilingColor = '#090d1a';
    windowGlowColor = '#a78bfa';
    windowGlowIntensity = 0.82;
    description = 'High-clearance holographic CAD decks, robotic test arms, cleanrooms, and laser optics prototyping.';
    keywords = ['prototype', 'ai', 'materials', 'cad', 'laser', 'cleanroom', 'r&d', pName.toLowerCase()];
    doors.push(
      makeRoomDoor(floor, 'proto-bay', pName, 'PROTO BAY', 'glass', [10, 0, 4.6], 'x', [0, 1.7, 5.4], [0, 1.7, -3.2], { accent: '#8b5cf6', restricted: true }),
      makeRoomDoor(floor, 'cad-room', 'Holographic CAD Chamber', 'CAD DECK', 'glass', [-11, 0, 4.6], 'x', [0, 1.7, 5.4], [0, 1.7, -3.2], { accent: '#38bdf8', restricted: true }),
    );
    npcs = [
      makeNpc(floor, 0, 'Materials Scientist', 'Cleanroom', 'research', [10, 0, 8.8], LAB_COATS),
      makeNpc(floor, 1, 'Robotics Lead', 'CAD Ops', 'observing', [-11, 0, 8.8], LAB_COATS),
      makeNpc(floor, 2, 'AI Researcher', 'Simulations', 'typing', [-14, 0, -7.2], TECH_SUITS),
    ];
  } else if (floor >= 71 && floor <= 75) {
    const cName = SHIELD_RD_NAMES[floor - 71];
    title = cName;
    department = 'Classified Bio & S.H.I.E.L.D. Labs';
    zone = 'research';
    archetype = 'classified_bio_shield';
    securityLevel = 2;
    accentColor = '#f43f5e';
    floorColor = '#171c26';
    ceilingColor = '#090c12';
    windowGlowColor = '#fda4af';
    windowGlowIntensity = 0.72;
    description = 'Reinforced glass containment chambers, encrypted S.H.I.E.L.D. contract workstations, and bio-hazard scanners.';
    keywords = ['classified', 'shield', 'bio', 'containment', 'restricted', 'research', cName.toLowerCase()];
    doors.push(
      makeRoomDoor(floor, 'containment', 'Containment Observation Bay', 'CONTAINMENT', 'blast', [-10, 0, 4.4], 'x', [0, 1.7, 5.2], [0, 1.7, -3.0], { accent: '#f43f5e', restricted: true }),
      makeRoomDoor(floor, 'shield-term', 'Encrypted Contract Suite', 'SHIELD OPS', 'blast', [10, 0, 4.4], 'x', [0, 1.7, 5.2], [0, 1.7, -3.0], { accent: '#ef4444', restricted: true }),
    );
    npcs = [
      makeNpc(floor, 0, 'Bio Specialist', 'Containment', 'research', [-10, 0, 8.2], LAB_COATS),
      makeNpc(floor, 1, 'Security Analyst', 'SHIELD Liaison', 'typing', [10, 0, 8.2], ['#1e293b']),
    ];
  } else if (floor === 76) {
    title = 'Grand Executive Guest Hall';
    department = 'Executive Wing • Levels 76–78';
    zone = 'executive';
    archetype = 'exec_guest_hall';
    securityLevel = 2;
    accentColor = '#fbbf24';
    floorColor = '#3f3328';
    ceilingColor = '#1c1612';
    windowGlowColor = '#fde68a';
    windowGlowIntensity = 0.85;
    linkedFloors = [77];
    description = 'Panoramic VIP skyline reception hall with sculptural seating, catering lounge, and open glass stairs to Floor 77.';
    keywords = ['executive', 'guest hall', 'vip', 'reception', 'f76'];
    doors.push(
      makeRoomDoor(floor, 'vip-lounge', 'VIP Panoramic Reception', 'VIP HALL', 'glass', [9.5, 0, 4.4], 'x', [0, 1.75, 5.2], [0, 1.75, -3.0], { accent: '#fbbf24' }),
      makeRoomDoor(floor, 'exec-meet', 'Executive Hospitality Suite', 'HOSPITALITY', 'wood', [-10.5, 0, 4.4], 'x', [0, 1.75, 5.2], [0, 1.75, -3.0], { accent: '#f59e0b' }),
    );
    npcs = [
      makeNpc(floor, 0, 'VIP Concierge', 'Guest Services', 'walking', [0, 0, 8.5], CORP_SUITS, { patrolTo: [7, 0, 8.5] }),
      makeNpc(floor, 1, 'Diplomat Guest', 'Visitor', 'lounging', [-10, 0, 8.0], CORP_SUITS),
    ];
  } else if (floor === 77) {
    title = 'CEO Suite — Pepper Potts';
    department = 'Executive Leadership Wing';
    zone = 'executive';
    archetype = 'ceo_suite';
    securityLevel = 3;
    accentColor = '#f59e0b';
    floorColor = '#4a3525';
    ceilingColor = '#1e1610';
    windowGlowColor = '#fef08a';
    windowGlowIntensity = 0.9;
    linkedFloors = [76, 78];
    description = 'Warm walnut-wood and glass CEO suite overlooking Midtown Manhattan with assistant lobby and private lounge.';
    keywords = ['ceo', 'pepper potts', 'executive', 'suite', 'leadership', 'f77'];
    doors.push(
      makeRoomDoor(floor, 'pepper-office', 'Pepper Potts CEO Office', 'CEO OFFICE', 'wood', [9.5, 0, 4.4], 'x', [0, 1.75, 5.2], [0, 1.75, -3.0], { accent: '#f59e0b', restricted: true }),
      makeRoomDoor(floor, 'exec-assistants', 'Leadership Lounge', 'LOUNGE', 'glass', [-10.5, 0, 4.4], 'x', [0, 1.75, 5.2], [0, 1.75, -3.0], { accent: '#fbbf24' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Pepper Potts', 'CEO, Stark Industries', 'typing', [10.5, 0, 8.5], ['#e2e8f0'], { skinColor: '#f6dfd0', hairColor: '#c2612b', isHero: true, heroTag: 'pepper' }),
      makeNpc(floor, 1, 'Executive Assistant', 'CEO Office', 'walking', [-9, 0, 8.2], CORP_SUITS, { patrolTo: [-4, 0, 8.2] }),
    ];
  } else if (floor === 78) {
    title = 'Tony Stark Office & High-Level Boardroom';
    department = 'Executive Leadership Wing';
    zone = 'executive';
    archetype = 'tony_office';
    securityLevel = 3;
    accentColor = '#38bdf8';
    floorColor = '#1e293b';
    ceilingColor = '#0b1120';
    windowGlowColor = '#bae6fd';
    windowGlowIntensity = 0.95;
    linkedFloors = [77];
    description = 'Sleek executive boardroom featuring a holographic global globe, private bar, and secure transition to the Workshop below/above.';
    keywords = ['tony stark', 'office', 'boardroom', 'executive', 'f78', 'hologram'];
    doors.push(
      makeRoomDoor(floor, 'tony-boardroom', 'Executive Hologram Boardroom', 'BOARDROOM', 'glass', [9.5, 0, 4.2], 'x', [0, 1.75, 5.0], [0, 1.75, -3.0], { accent: '#38bdf8', restricted: true }),
      makeRoomDoor(floor, 'private-bar', 'Sky Executive Lounge', 'PRIVATE BAR', 'wood', [-10, 0, 4.2], 'x', [0, 1.75, 5.0], [0, 1.75, -3.0], { accent: '#f59e0b', restricted: true }),
    );
    npcs = [
      makeNpc(floor, 0, 'Tony Stark', 'Chief Technologist', 'observing', [9.5, 0, 8.0], ['#1e293b'], { skinColor: '#e8c0a0', hairColor: '#1a1614', isHero: true, heroTag: 'tony' }),
      makeNpc(floor, 1, 'Board Advisor', 'Executive Council', 'meeting', [12.5, 0, 7.6], CORP_SUITS),
    ];
  } else if (floor === 79) {
    title = 'Private Workshop & Iron Legion Vault';
    department = 'Tony Stark • Personal R&D';
    zone = 'workshop';
    archetype = 'workshop_armor';
    securityLevel = 3;
    accentColor = '#38bdf8';
    floorColor = '#1b2432';
    ceilingColor = '#070b14';
    windowGlowColor = '#7dd3fc';
    windowGlowIntensity = 1.2;
    description = 'Fortified soundproof workshop with Hall of Armor suits (Mark I–XLII), Dum-E & U robotic arms, holo suit tables, supercar lift, and heavy freight bay.';
    keywords = ['workshop', 'hall of armor', 'iron man', 'dum-e', 'tony stark', 'mark', 'iron legion', 'f79', 'suit'];
    doors.push(
      makeRoomDoor(floor, 'hall-of-armor', 'Hall of Armor Alcoves', 'HALL OF ARMOR', 'blast', [-9.8, 0, 4.2], 'x', [0, 1.75, 5.0], [0, 1.75, -3.2], { accent: '#ef4444', restricted: true, width: 2.4 }),
      makeRoomDoor(floor, 'holo-bench', 'Suit Design Holo-Workshop', 'WORKSHOP', 'glass', [9.5, 0, 4.2], 'x', [0, 1.75, 5.0], [0, 1.75, -3.2], { accent: '#38bdf8', restricted: true }),
      makeRoomDoor(floor, 'freight-bay', 'Workshop Freight & Armor Bay', 'FREIGHT BAY', 'freight', [5.0, 0, -5.0], 'x', [0, 1.8, -5.2], [0, 1.8, 2.8], { accent: '#eab308', restricted: true }),
    );
    npcs = [
      makeNpc(floor, 0, 'Tony Stark', 'Iron Man', 'repair', [9.5, 0, 8.0], ['#991b1b'], { skinColor: '#e8c0a0', hairColor: '#1a1614', isHero: true, heroTag: 'tony' }),
      makeNpc(floor, 1, 'Iron Legion Drone', 'Automated Guard', 'observing', [-11.5, 0, -7.2], ['#334155']),
    ];
  } else if (floor === 80) {
    title = 'Avengers Penthouse & Landing Pad';
    department = 'Iconic Duplex • Lower Level';
    zone = 'penthouse';
    archetype = 'penthouse_lower';
    securityLevel = 3;
    accentColor = '#38bdf8';
    floorColor = '#2d3748';
    ceilingColor = '#0f172a';
    windowGlowColor = '#bae6fd';
    windowGlowIntensity = 1.25;
    linkedFloors = [81];
    description = 'The iconic MCU Avengers social hub with sunken lounge sofas, glowing bar, gourmet kitchen, mission briefing hologram, and sliding glass doors out to the Cantilevered Quinjet Landing Pad.';
    keywords = ['penthouse', 'common room', 'kitchen', 'bar', 'landing pad', 'quinjet', 'avengers', 'f80', 'lounge'];
    doors.push(
      makeRoomDoor(floor, 'landing-pad-door', 'Cantilevered Landing Pad & Quinjet', 'LANDING PAD', 'sliding_glass', [-1.0, 0, halfD - 0.3], 'x', [0, 3.0, 15.5], [0, 2.1, -6.0], { accent: '#22d3ee', width: 4.0, height: 3.0 }),
      makeRoomDoor(floor, 'penthouse-bar', 'Glowing Bar & Gourmet Kitchen', 'BAR & KITCHEN', 'glass', [9.5, 0, 4.0], 'x', [0, 1.7, 4.8], [0, 1.7, -3.2], { accent: '#f59e0b' }),
      makeRoomDoor(floor, 'sunken-lounge', 'Sunken Avengers Lounge', 'COMMON ROOM', 'glass', [-9.5, 0, 4.0], 'x', [0, 1.7, 4.8], [0, 1.7, -3.2], { accent: '#38bdf8' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Tony Stark', 'Host / Iron Man', 'lounging', [9.2, 0, 7.6], ['#1e293b'], { isHero: true, heroTag: 'tony', skinColor: '#e8c0a0', hairColor: '#1a1614' }),
      makeNpc(floor, 1, 'Steve Rogers', 'Captain America', 'lounging', [-9.5, 0, 7.8], ['#1d4ed8'], { isHero: true, heroTag: 'steve', skinColor: '#f2d2b6', hairColor: '#b48a52' }),
      makeNpc(floor, 2, 'Natasha Romanoff', 'Black Widow', 'walking', [-1.0, 0, 8.8], ['#0f172a'], { isHero: true, heroTag: 'natasha', patrolTo: [4.5, 0, 8.8], skinColor: '#f6dfd0', hairColor: '#9a3412' }),
      makeNpc(floor, 3, 'Thor Odinson', 'God of Thunder', 'lounging', [-12.0, 0, 6.2], ['#7f1d1d'], { isHero: true, heroTag: 'thor', skinColor: '#f2d2b6', hairColor: '#ca8a04' }),
    ];
  } else if (floor === 81) {
    title = 'Penthouse Mezzanine & Strategy Loft';
    department = 'Iconic Duplex • Upper Level';
    zone = 'penthouse';
    archetype = 'penthouse_upper';
    securityLevel = 3;
    accentColor = '#38bdf8';
    floorColor = '#334155';
    ceilingColor = '#0f172a';
    windowGlowColor = '#bae6fd';
    windowGlowIntensity = 1.1;
    linkedFloors = [80];
    description = 'Upper split-level gallery overlooking the Penthouse lounge and Quinjet deck, complete with briefing consoles and glass railings.';
    keywords = ['penthouse', 'mezzanine', 'duplex', 'loft', 'briefing', 'f81'];
    doors.push(
      makeRoomDoor(floor, 'loft-gallery', 'Overlook Strategy Loft', 'MEZZANINE', 'glass', [9.0, 0, 3.8], 'x', [0, 1.7, 4.8], [0, 1.7, -3.0], { accent: '#38bdf8' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Clint Barton', 'Hawkeye', 'observing', [8.5, 0, 7.6], ['#312e81'], { isHero: true, heroTag: 'clint', skinColor: '#f2d2b6', hairColor: '#5c4033' }),
      makeNpc(floor, 1, 'Bruce Banner', 'Scientist', 'research', [-9.0, 0, 7.4], ['#3f6212'], { isHero: true, heroTag: 'bruce', skinColor: '#e8c0a0', hairColor: '#1f2937' }),
    ];
  } else if (floor === 82) {
    title = 'Sky Swimming Pool & Spa';
    department = 'Avengers Lifestyle Deck';
    zone = 'avengers';
    archetype = 'sky_pool';
    securityLevel = 3;
    accentColor = '#06b6d4';
    floorColor = '#164e63';
    ceilingColor = '#082f49';
    windowGlowColor = '#67e8f9';
    windowGlowIntensity = 1.15;
    description = 'Heated glass-edge infinity swimming pool overlooking Midtown Manhattan, loungers, tropical greenery, sauna, and spa suites.';
    keywords = ['swimming pool', 'pool', 'spa', 'sauna', 'sky pool', 'infinity', 'f82', 'relax'];
    doors.push(
      makeRoomDoor(floor, 'pool-deck', 'Cantilevered Infinity Pool Deck', 'POOL DECK', 'sliding_glass', [0, 0, 4.4], 'x', [0, 1.9, 4.6], [0, 1.9, -2.5], { accent: '#22d3ee', width: 2.6 }),
      makeRoomDoor(floor, 'spa-sauna', 'Cedar Sauna & Spa Room', 'SPA & SAUNA', 'wood', [-9.2, 0, -4.6], 'x', [0, 1.65, -3.4], [0, 1.65, 2.4], { accent: '#f59e0b' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Guest Swimmer', 'Pool', 'swimming', [0, -0.35, 7.6], ['#0284c7']),
      makeNpc(floor, 1, 'Steve Rogers', 'Morning Lap', 'swimming', [3.2, -0.35, 7.8], ['#1d4ed8'], { isHero: true, heroTag: 'steve' }),
      makeNpc(floor, 2, 'Spa Guest', 'Lounging', 'lounging', [-8.5, 0, 6.2], ['#e2e8f0']),
    ];
  } else if (floor === 83) {
    title = 'Gaming, Esports & Home Cinema';
    department = 'Avengers Entertainment Deck';
    zone = 'avengers';
    archetype = 'gaming_entertainment';
    securityLevel = 3;
    accentColor = '#ec4899';
    floorColor = '#18182b';
    ceilingColor = '#090915';
    windowGlowColor = '#f472b6';
    windowGlowIntensity = 1.05;
    description = 'High-end PC/VR gaming pods, neon arcade cabinets, racing simulators, billiard tables, and a tiered private home cinema.';
    keywords = ['gaming', 'esports', 'arcade', 'cinema', 'movie', 'vr', 'pool table', 'f83', 'entertainment'];
    doors.push(
      makeRoomDoor(floor, 'gaming-arcade', 'Esports & Neon Arcade Zone', 'ARCADE', 'glass', [-8.5, 0, 3.8], 'x', [0, 1.7, 3.8], [0, 1.7, -2.6], { accent: '#ec4899' }),
      makeRoomDoor(floor, 'home-cinema', 'Tiered Private Home Cinema', 'CINEMA', 'wood', [8.0, 0, 3.8], 'x', [0, 1.7, 3.8], [0, 1.7, -2.6], { accent: '#a855f7' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Clint Barton', 'Arcade High-Score', 'gaming', [-9.0, 0, 6.6], ['#312e81'], { isHero: true, heroTag: 'clint' }),
      makeNpc(floor, 1, 'Peter Intern', 'Esports Pod', 'gaming', [-6.0, 0, 6.8], ['#e11d48']),
      makeNpc(floor, 2, 'Guest Gamer', 'Racing Sim', 'gaming', [7.8, 0, 6.8], TECH_SUITS),
    ];
  } else if (floor === 84) {
    title = 'Grand Culinary Kitchen & Communal Dining';
    department = 'Avengers Culinary Floor';
    zone = 'avengers';
    archetype = 'grand_kitchen';
    securityLevel = 3;
    accentColor = '#f59e0b';
    floorColor = '#332d26';
    ceilingColor = '#1c1917';
    windowGlowColor = '#fde68a';
    windowGlowIntensity = 0.85;
    description = 'Stainless-steel chef islands, commercial ranges, walk-in pantry/store room, and panoramic Manhattan communal dining hall.';
    keywords = ['kitchen', 'dining', 'chef', 'food', 'pantry', 'f84', 'culinary'];
    doors.push(
      makeRoomDoor(floor, 'chef-kitchen', 'Chef Islands & Prep Kitchen', 'KITCHEN', 'glass', [-8.5, 0, 3.6], 'x', [0, 1.65, 3.8], [0, 1.65, -2.4], { accent: '#f59e0b' }),
      makeRoomDoor(floor, 'dining-hall', 'Panoramic Communal Dining', 'DINING HALL', 'glass', [7.8, 0, 3.6], 'x', [0, 1.65, 3.8], [0, 1.65, -2.4], { accent: '#fbbf24' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Chef Marcel', 'Executive Chef', 'cooking', [-8.5, 0, 6.2], ['#f8fafc']),
      makeNpc(floor, 1, 'Sous Chef', 'Prep Island', 'cooking', [-6.0, 0, 6.2], ['#e2e8f0']),
      makeNpc(floor, 2, 'Thor Odinson', 'Feasting', 'lounging', [7.8, 0, 6.2], ['#7f1d1d'], { isHero: true, heroTag: 'thor' }),
    ];
  } else if (floor === 85) {
    title = 'Grand Guest Social Hall';
    department = 'Hospitality & Diplomacy';
    zone = 'avengers';
    archetype = 'grand_social_hall';
    securityLevel = 3;
    accentColor = '#fbbf24';
    floorColor = '#3d2f23';
    ceilingColor = '#1b140e';
    windowGlowColor = '#fef3c7';
    windowGlowIntensity = 0.9;
    description = 'Luxury fireplace lounge, grand piano, and panoramic glass viewing galleries for visiting allies and diplomats.';
    keywords = ['guest hall', 'social', 'piano', 'fireplace', 'lounge', 'f85'];
    doors.push(
      makeRoomDoor(floor, 'piano-lounge', 'Grand Piano & Fireplace Hall', 'SOCIAL HALL', 'wood', [0, 0, 4.0], 'x', [0, 1.7, 3.8], [0, 1.7, -2.6], { accent: '#fbbf24', width: 2.2 }),
    );
    npcs = [
      makeNpc(floor, 0, 'Pianist', 'Live Music', 'lounging', [-4.5, 0, 6.2], ['#0f172a']),
      makeNpc(floor, 1, 'Visiting Ally', 'Fireplace Lounge', 'meeting', [4.5, 0, 6.4], CORP_SUITS),
    ];
  } else if (floor === 86 || floor === 87) {
    title = `Luxury Guest Bedroom Suites (${floor === 86 ? 'West Wing' : 'East Wing'})`;
    department = 'Avengers Hospitality';
    zone = 'avengers';
    archetype = 'guest_bedrooms';
    securityLevel = 3;
    accentColor = '#c084fc';
    floorColor = '#3b3342';
    ceilingColor = '#1c1824';
    windowGlowColor = '#e9d5ff';
    windowGlowIntensity = 0.72;
    description = 'Furnished panoramic guest bedrooms with king beds, wardrobes, study desks, ambient lighting, and glass en-suite baths.';
    keywords = ['guest room', 'bedroom', 'suite', 'hotel', 'bed', 'f' + floor];
    doors.push(
      makeRoomDoor(floor, 'suite-west', 'Panoramic Guest Suite A', 'SUITE A', 'wood', [-7.6, 0, 3.4], 'x', [0, 1.6, 3.5], [0, 1.6, -2.3], { accent: '#c084fc' }),
      makeRoomDoor(floor, 'suite-east', 'Panoramic Guest Suite B', 'SUITE B', 'wood', [7.2, 0, 3.4], 'x', [0, 1.6, 3.5], [0, 1.6, -2.3], { accent: '#a855f7' }),
    );
    npcs = [
      makeNpc(floor, 0, 'Hospitality Guest', 'Reading', 'lounging', [-7.2, 0, 5.8], CORP_SUITS),
      makeNpc(floor, 1, 'Suite Steward', 'Housekeeping', 'walking', [4.0, 0, 5.0], ['#1e293b'], { patrolTo: [7.0, 0, 5.0] }),
    ];
  } else if (floor === 88 || floor === 89) {
    title = floor === 88
      ? 'Avengers Living Quarters (Steve, Natasha & Thor)'
      : 'Avengers Living Quarters (Tony & Pepper, Clint, Bruce)';
    department = 'Private Residences';
    zone = 'avengers';
    archetype = 'avengers_apartments';
    securityLevel = 3;
    accentColor = '#38bdf8';
    floorColor = '#2d333d';
    ceilingColor = '#11151d';
    windowGlowColor = '#bae6fd';
    windowGlowIntensity = 0.85;
    linkedFloors = floor === 88 ? [89] : [88];
    description = floor === 88
      ? 'Custom themed private apartments for Steve Rogers (warm minimalist), Natasha Romanoff (sleek tactical), and Thor (Asgardian dining hall).'
      : 'Master residence for Tony & Pepper alongside custom private suites for Clint Barton and Bruce Banner.';
    keywords = ['apartment', 'living quarters', 'avengers', 'steve rogers', 'natasha', 'thor', 'clint', 'bruce', 'tony', 'pepper', 'bedroom', 'f' + floor];
    if (floor === 88) {
      doors.push(
        makeRoomDoor(floor, 'apt-steve', "Steve Rogers' Apartment", 'STEVE ROGERS', 'wood', [-7.6, 0, 3.2], 'x', [0, 1.55, 3.0], [0, 1.55, -2.2], { accent: '#3b82f6' }),
        makeRoomDoor(floor, 'apt-natasha', "Natasha Romanoff's Suite", 'NATASHA', 'glass', [0, 0, 3.6], 'x', [0, 1.55, 3.0], [0, 1.55, -2.2], { accent: '#ef4444' }),
        makeRoomDoor(floor, 'apt-thor', "Thor's Asgardian Hall", 'THOR', 'wood', [6.8, 0, 3.2], 'x', [0, 1.55, 3.0], [0, 1.55, -2.2], { accent: '#f59e0b' }),
      );
      npcs = [
        makeNpc(floor, 0, 'Steve Rogers', 'Apartment', 'lounging', [-7.5, 0, 5.2], ['#1d4ed8'], { isHero: true, heroTag: 'steve' }),
        makeNpc(floor, 1, 'Natasha Romanoff', 'Tactical Suite', 'typing', [0, 0, 5.4], ['#0f172a'], { isHero: true, heroTag: 'natasha' }),
        makeNpc(floor, 2, 'Thor Odinson', 'Asgardian Table', 'lounging', [6.8, 0, 5.2], ['#7f1d1d'], { isHero: true, heroTag: 'thor' }),
      ];
    } else {
      doors.push(
        makeRoomDoor(floor, 'apt-tony', 'Tony & Pepper Master Suite', 'TONY & PEPPER', 'glass', [-7.0, 0, 3.0], 'x', [0, 1.55, 2.8], [0, 1.55, -2.2], { accent: '#38bdf8' }),
        makeRoomDoor(floor, 'apt-clint', "Clint Barton's Suite", 'CLINT', 'wood', [0, 0, 3.4], 'x', [0, 1.55, 2.8], [0, 1.55, -2.2], { accent: '#8b5cf6' }),
        makeRoomDoor(floor, 'apt-bruce', "Bruce Banner's Study Suite", 'BRUCE', 'wood', [6.4, 0, 3.0], 'x', [0, 1.55, 2.8], [0, 1.55, -2.2], { accent: '#22c55e' }),
      );
      npcs = [
        makeNpc(floor, 0, 'Tony Stark', 'Master Suite', 'lounging', [-6.8, 0, 4.9], ['#1e293b'], { isHero: true, heroTag: 'tony' }),
        makeNpc(floor, 1, 'Pepper Potts', 'Master Suite', 'lounging', [-5.8, 0, 4.9], ['#e2e8f0'], { isHero: true, heroTag: 'pepper' }),
        makeNpc(floor, 2, 'Clint Barton', 'Rest Suite', 'lounging', [0, 0, 5.0], ['#312e81'], { isHero: true, heroTag: 'clint' }),
        makeNpc(floor, 3, 'Bruce Banner', 'Reading', 'research', [6.4, 0, 4.9], ['#3f6212'], { isHero: true, heroTag: 'bruce' }),
      ];
    }
  } else if (floor === 90) {
    title = 'Combat Training Gym & Armory';
    department = 'Tactical Readiness';
    zone = 'avengers';
    archetype = 'combat_gym';
    securityLevel = 3;
    accentColor = '#ef4444';
    floorColor = '#27272a';
    ceilingColor = '#09090b';
    windowGlowColor = '#fca5a5';
    windowGlowIntensity = 0.85;
    description = 'Sparring mat, hanging heavy punching bags, free-weight racks, holographic tactical training deck, and glass-cased weapons armory.';
    keywords = ['gym', 'training', 'combat', 'armory', 'boxing', 'sparring', 'weights', 'f90'];
    doors.push(
      makeRoomDoor(floor, 'sparring-ring', 'Sparring & Heavy Bag Gym', 'COMBAT GYM', 'glass', [-6.2, 0, 3.0], 'x', [0, 1.55, 2.8], [0, 1.55, -2.0], { accent: '#ef4444' }),
      makeRoomDoor(floor, 'tactical-armory', 'Glass Weapons & Gear Armory', 'ARMORY', 'blast', [6.0, 0, 3.0], 'x', [0, 1.55, 2.8], [0, 1.55, -2.0], { accent: '#f97316', restricted: true }),
    );
    npcs = [
      makeNpc(floor, 0, 'Steve Rogers', 'Heavy Bag Training', 'sparring', [-6.0, 0, 4.8], ['#1d4ed8'], { isHero: true, heroTag: 'steve' }),
      makeNpc(floor, 1, 'Natasha Romanoff', 'Sparring Drills', 'sparring', [-4.6, 0, 4.8], ['#0f172a'], { isHero: true, heroTag: 'natasha' }),
    ];
  } else if (floor === 91) {
    title = "Bruce Banner's Bio & Alien Tech Lab";
    department = 'Upper Science Division';
    zone = 'avengers';
    archetype = 'banner_lab';
    securityLevel = 3;
    accentColor = '#22c55e';
    floorColor = '#162421';
    ceilingColor = '#070f0d';
    windowGlowColor = '#86efac';
    windowGlowIntensity = 1.0;
    linkedFloors = [92];
    description = 'Spectrometers, glowing bio-containment cylinders, holographic DNA & Chitauri tech displays, and clean workstations.';
    keywords = ['banner', 'bruce', 'bio lab', 'alien tech', 'chitauri', 'dna', 'science', 'f91'];
    doors.push(
      makeRoomDoor(floor, 'alien-lab', 'Chitauri & Bio-Tech Lab', 'BANNER LAB', 'glass', [0, 0, 3.2], 'x', [0, 1.55, 2.8], [0, 1.55, -2.1], { accent: '#22c55e', restricted: true }),
    );
    npcs = [
      makeNpc(floor, 0, 'Bruce Banner', 'Chief Biochemist', 'research', [-2.5, 0, 4.6], ['#3f6212'], { isHero: true, heroTag: 'bruce' }),
      makeNpc(floor, 1, 'Tony Stark', 'Tech Review', 'observing', [2.5, 0, 4.6], ['#1e293b'], { isHero: true, heroTag: 'tony' }),
    ];
  } else if (floor === 92) {
    title = 'Medical Bay & Regeneration Cradle Lab';
    department = 'Advanced Bio-Medical';
    zone = 'avengers';
    archetype = 'medical_cradle';
    securityLevel = 3;
    accentColor = '#22d3ee';
    floorColor = '#cbd5e1';
    ceilingColor = '#0f172a';
    windowGlowColor = '#a5f3fc';
    windowGlowIntensity = 1.15;
    linkedFloors = [91];
    description = 'Glowing Regeneration Cradle chamber (Vision origin), surgical robotics, diagnostic scanners, and recovery beds.';
    keywords = ['medical', 'cradle', 'vision', 'hospital', 'surgery', 'med bay', 'f92'];
    doors.push(
      makeRoomDoor(floor, 'cradle-bay', 'Regeneration Cradle Chamber', 'CRADLE BAY', 'glass', [0, 0, 3.0], 'x', [0, 1.55, 2.6], [0, 1.55, -2.0], { accent: '#22d3ee', restricted: true }),
    );
    npcs = [
      makeNpc(floor, 0, 'Dr. Helen Cho', 'Genetics Lead', 'research', [-1.8, 0, 4.3], ['#f8fafc']),
      makeNpc(floor, 1, 'Medical Tech', 'Diagnostics', 'observing', [2.4, 0, 4.3], ['#e0f2fe']),
    ];
  } else if (floor === 93) {
    title = 'Spire Apex, J.A.R.V.I.S. AI Core & Observatory';
    department = 'Apex Crown • 360° Deck';
    zone = 'apex';
    archetype = 'apex_ai_core';
    securityLevel = 3;
    accentColor = '#f59e0b';
    floorColor = '#0f172a';
    ceilingColor = '#020617';
    windowGlowColor = '#38bdf8';
    windowGlowIntensity = 1.7;
    description = 'Central golden-orange & cyan holographic J.A.R.V.I.S. neural sphere, tower defense radar consoles, and breathtaking 360° Manhattan apex observation deck.';
    keywords = ['apex', 'jarvis', 'ai core', 'observatory', 'top floor', 'roof', 'spire', 'f93', '360'];
    doors.push(
      makeRoomDoor(floor, 'jarvis-core', 'J.A.R.V.I.S. Neural Core & Deck', 'AI CORE', 'sliding_glass', [0, 0, 2.8], 'x', [0, 1.65, 2.4], [0, 1.65, -2.1], { accent: '#f59e0b', width: 2.2 }),
    );
    npcs = [
      makeNpc(floor, 0, 'Tony Stark', 'System Check', 'observing', [2.0, 0, 4.1], ['#1e293b'], { isHero: true, heroTag: 'tony' }),
    ];
  }

  return {
    floor,
    code,
    title,
    department,
    zone,
    archetype,
    securityLevel,
    allowedLifts: getAllowedLifts(floor),
    accentColor,
    floorColor,
    ceilingColor,
    windowGlowColor,
    windowGlowIntensity,
    description,
    keywords,
    linkedFloors,
    doors,
    npcs,
  };
}

export const FLOOR_MANIFEST: FloorDef[] = ALL_FLOORS.map(buildFloor);

export const FLOOR_BY_NUMBER: Record<FloorNumber, FloorDef> = Object.fromEntries(
  FLOOR_MANIFEST.map((f) => [f.floor, f]),
) as Record<FloorNumber, FloorDef>;

export function getFloorDef(floor: FloorNumber): FloorDef {
  return FLOOR_BY_NUMBER[floor] ?? FLOOR_BY_NUMBER[1];
}

export function getDoorWorldCamera(floor: FloorNumber, door: DoorSpec, inside: boolean): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const fy = getFloorY(floor);
  const p = inside ? door.insideCameraPos : door.outsideCameraPos;
  const t = inside ? door.insideTarget : door.outsideTarget;
  return {
    position: [p[0], fy + p[1], p[2]],
    target: [t[0], fy + t[1], t[2]],
  };
}
export { FLOOR_HEIGHT };
