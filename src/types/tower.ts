export type FloorNumber = number; // -3, -2, -1, 1..93 (0 skipped)

export type ZoneId =
  | 'basement'
  | 'lobby'
  | 'corporate'
  | 'tech'
  | 'data'
  | 'research'
  | 'executive'
  | 'workshop'
  | 'penthouse'
  | 'avengers'
  | 'apex';

export type FloorArchetype =
  | 'arc_reactor'
  | 'underground_parking'
  | 'utility_vault'
  | 'lobby_garage'
  | 'parking_deck'
  | 'store_room'
  | 'corporate_office'
  | 'meeting_conference'
  | 'web_dev'
  | 'os_build'
  | 'server_datacenter'
  | 'hardware_repair'
  | 'student_rd'
  | 'ai_materials_lab'
  | 'classified_bio_shield'
  | 'exec_guest_hall'
  | 'ceo_suite'
  | 'tony_office'
  | 'workshop_armor'
  | 'penthouse_lower'
  | 'penthouse_upper'
  | 'sky_pool'
  | 'gaming_entertainment'
  | 'grand_kitchen'
  | 'grand_social_hall'
  | 'guest_bedrooms'
  | 'avengers_apartments'
  | 'combat_gym'
  | 'banner_lab'
  | 'medical_cradle'
  | 'apex_ai_core';

export type LiftBankId = 'public' | 'restricted' | 'express' | 'freight' | 'security';

export type CameraMode = 'orbit' | 'cutaway' | 'walk' | 'interior';

export type TimeOfDay = 'day' | 'sunset' | 'night';

export type SignageMode = 'STARK' | 'AVENGERS';

export type DoorStyle = 'glass' | 'blast' | 'sliding_glass' | 'stairwell' | 'freight' | 'wood';

export interface DoorSpec {
  id: string;
  floor: FloorNumber;
  label: string;
  roomName: string;
  style: DoorStyle;
  position: [number, number, number]; // local to floor origin (floor slab top = y=0)
  axis: 'x' | 'z';
  width?: number;
  height?: number;
  openDir?: 1 | -1;
  /** Camera position (local to floor) when standing INSIDE after clicking door once */
  insideCameraPos: [number, number, number];
  insideTarget: [number, number, number];
  /** Camera position (local to floor) when stepping back OUTSIDE on second click */
  outsideCameraPos: [number, number, number];
  outsideTarget: [number, number, number];
  /** Optional stairwell target floor when entering stairwell door */
  stairTargetFloor?: FloorNumber;
  /** Security restriction indicator */
  restricted?: boolean;
  /** Color accent for signage/status light */
  accent?: string;
}

export type NpcActivity =
  | 'typing'
  | 'walking'
  | 'meeting'
  | 'research'
  | 'repair'
  | 'cooking'
  | 'swimming'
  | 'gaming'
  | 'sparring'
  | 'patrol'
  | 'lounging'
  | 'observing';

export interface NpcSpec {
  id: string;
  name: string;
  role: string;
  activity: NpcActivity;
  position: [number, number, number];
  rotationY?: number;
  patrolTo?: [number, number, number];
  suitColor: string;
  skinColor: string;
  hairColor: string;
  isHero?: boolean;
  heroTag?: 'tony' | 'pepper' | 'steve' | 'natasha' | 'thor' | 'clint' | 'bruce';
}

export interface FloorDef {
  floor: FloorNumber;
  code: string; // e.g. 'B3', 'F01', 'F79', 'F93'
  title: string;
  department: string;
  zone: ZoneId;
  archetype: FloorArchetype;
  securityLevel: 0 | 1 | 2 | 3; // 0 Public, 1 Staff, 2 Restricted R&D, 3 Executive/Core
  allowedLifts: LiftBankId[];
  accentColor: string;
  floorColor: string;
  ceilingColor: string;
  windowGlowColor: string;
  windowGlowIntensity: number;
  description: string;
  keywords: string[];
  linkedFloors?: FloorNumber[];
  doors: DoorSpec[];
  npcs: NpcSpec[];
}

export interface LiftCarState {
  bankId: LiftBankId;
  carIndex: number;
  currentFloorY: number; // smooth world floor index in continuous Y space (e.g. meters)
  currentFloor: FloorNumber;
  targetFloor: FloorNumber | null;
  doorOpen: number; // 0..1
  moving: boolean;
  direction: -1 | 0 | 1;
  passengers: number;
  maxCapacity: number;
}

export interface LiftBankDef {
  id: LiftBankId;
  name: string;
  shortLabel: string;
  description: string;
  color: string;
  minFloor: FloorNumber;
  maxFloor: FloorNumber;
  /** Exact floors this lift can stop at (for express bypass!) */
  allowedFloors: FloorNumber[];
  speedMetersPerSec: number;
  carWidth: number;
  carHeight: number;
  carDepth: number;
  maxCapacity: number;
  cars: Array<{
    x: number;
    z: number;
    facing: 1 | -1 | 'east';
  }>;
  glass?: boolean;
  freight?: boolean;
}

export interface CameraRequest {
  id: number;
  position: [number, number, number];
  target: [number, number, number];
  instant?: boolean;
  roomLabel?: string;
}

export interface JarvisAlert {
  id: number;
  title: string;
  message: string;
  tone: 'info' | 'warning' | 'danger' | 'success';
  timestamp: number;
}
