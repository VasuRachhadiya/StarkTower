import { create } from 'zustand';
import { getDoorWorldCamera, getFloorDef } from '../data/floorManifest';
import {
  formatFloorCode,
  getFloorFootprint,
  getFloorY,
  LIFT_BANK_ORDER,
  LIFT_BANKS,
} from '../data/towerGeometry';
import type {
  CameraMode,
  CameraRequest,
  DoorSpec,
  FloorNumber,
  JarvisAlert,
  LiftBankId,
  LiftCarState,
  SignageMode,
  TimeOfDay,
} from '../types/tower';
import { playSound } from '../utils/audio';

function createInitialLiftStates(): Record<LiftBankId, LiftCarState[]> {
  const map = {} as Record<LiftBankId, LiftCarState[]>;
  for (const id of LIFT_BANK_ORDER) {
    const def = LIFT_BANKS[id];
    const startFloor: FloorNumber =
      id === 'public' ? 1 : id === 'restricted' ? 56 : id === 'express' ? 80 : id === 'freight' ? 79 : 65;
    map[id] = def.cars.map((_, carIndex) => {
      const f = id === 'public' && carIndex === 1 ? 18 : id === 'public' && carIndex === 2 ? 36 : startFloor;
      return {
        bankId: id,
        carIndex,
        currentFloorY: getFloorY(f),
        currentFloor: f,
        targetFloor: null,
        doorOpen: 0,
        moving: false,
        direction: 0,
        passengers: id === 'public' ? 3 + carIndex * 2 : id === 'freight' ? 2 : 1,
        maxCapacity: def.maxCapacity,
      };
    });
  }
  return map;
}

let alertSeq = 1;
let cameraSeq = 1;

interface RidingState {
  bankId: LiftBankId;
  carIndex: number;
  targetFloor: FloorNumber;
}

interface TowerStore {
  activeFloor: FloorNumber;
  cameraMode: CameraMode;
  panMode: boolean; // OneSoftwareOffice-style drag-to-move (left/right/up/down) toggle
  timeOfDay: TimeOfDay;
  signageMode: SignageMode;
  lockdown: boolean;
  coulsonOverride: boolean;
  cutawayAmount: number; // 0 = solid exterior, 1 = full x-ray slice
  xraySliceHeight: number; // slice elevation in meters when cutaway > 0
  hudCollapsed: boolean;
  audioEnabled: boolean;
  directoryOpen: boolean;
  liftPanelOpen: boolean;
  quinjetHovering: boolean;
  securityClearance: 0 | 1 | 2 | 3;

  // Doors: map of doorId -> isOpen (also tracks which door user entered!)
  openDoors: Record<string, boolean>;
  activeRoomDoorId: string | null;
  activeRoomLabel: string | null;

  // Lifts live state (high-frequency interpolation happens in TransitCore ref, synced cleanly here)
  lifts: Record<LiftBankId, LiftCarState[]>;
  ridingLift: RidingState | null;

  // Camera commands
  cameraRequest: CameraRequest;

  // V.E.R.A. notifications
  alerts: JarvisAlert[];

  // Actions
  pushAlert: (title: string, message: string, tone?: JarvisAlert['tone']) => void;
  dismissAlert: (id: number) => void;
  setActiveFloor: (floor: FloorNumber, focusCamera?: boolean) => void;
  setCameraMode: (mode: CameraMode) => void;
  setPanMode: (v: boolean) => void;
  setTimeOfDay: (tod: TimeOfDay) => void;
  toggleSignageMode: () => void;
  toggleLockdown: () => void;
  toggleCoulsonOverride: () => void;
  setCutawayAmount: (v: number) => void;
  setXraySliceHeight: (v: number) => void;
  setHudCollapsed: (v: boolean) => void;
  setAudioEnabled: (v: boolean) => void;
  setDirectoryOpen: (v: boolean) => void;
  setLiftPanelOpen: (v: boolean) => void;
  toggleQuinjetHover: () => void;
  requestCamera: (position: [number, number, number], target: [number, number, number], instant?: boolean, roomLabel?: string) => void;
  focusExteriorHero: () => void;
  focusFloor: (floor: FloorNumber, angle?: 'overview' | 'interior') => void;
  toggleDoor: (door: DoorSpec) => void;
  exitCurrentRoom: () => void;
  commandLift: (bankId: LiftBankId, targetFloor: FloorNumber, carIndex?: number, boardUser?: boolean) => boolean;
  syncLiftCar: (bankId: LiftBankId, carIndex: number, patch: Partial<LiftCarState>) => void;
  stopRiding: () => void;
  triggerCapacityEasterEgg: (bankId: LiftBankId) => void;
}

export const useTowerStore = create<TowerStore>((set, get) => ({
  activeFloor: 80,
  cameraMode: 'orbit',
  panMode: false,
  timeOfDay: 'sunset',
  signageMode: 'STARK',
  lockdown: false,
  coulsonOverride: false,
  cutawayAmount: 0.15,
  xraySliceHeight: 340,
  hudCollapsed: false,
  audioEnabled: true,
  directoryOpen: true,
  liftPanelOpen: false,
  quinjetHovering: false,
  securityClearance: 3,

  openDoors: {},
  activeRoomDoorId: null,
  activeRoomLabel: null,

  lifts: createInitialLiftStates(),
  ridingLift: null,

  // Hero establishing view looking up toward cantilevered pad & VELTA sign
  cameraRequest: {
    id: 1,
    position: [215, 315, 445],
    target: [0, 220, 0],
    instant: true,
  },

  alerts: [
    {
      id: alertSeq++,
      title: 'J.A.R.V.I.S. ONLINE',
      message: 'Welcome back, sir. All 93 floors + 3 sub-levels ready. Use Move/Orbit toggle to drag in any direction, and click any door to enter.',
      tone: 'info',
      timestamp: Date.now(),
    },
  ],

  pushAlert: (title, message, tone = 'info') => {
    const id = alertSeq++;
    set((s) => ({
      alerts: [{ id, title, message, tone, timestamp: Date.now() }, ...s.alerts].slice(0, 4),
    }));
    setTimeout(() => {
      set((s) => ({ alerts: s.alerts.filter((a) => a.id !== id) }));
    }, 6200);
  },

  dismissAlert: (id) => set((s) => ({ alerts: s.alerts.filter((a) => a.id !== id) })),

  setActiveFloor: (floor, focusCamera = true) => {
    const valid = floor === 0 ? 1 : Math.max(-3, Math.min(93, floor));
    set({ activeFloor: valid, activeRoomDoorId: null, activeRoomLabel: null });
    if (focusCamera) {
      get().focusFloor(valid, get().cameraMode === 'interior' ? 'interior' : 'overview');
    }
  },

  setCameraMode: (mode) => {
    const prev = get().cameraMode;
    set({ cameraMode: mode });
    if (mode === 'orbit' && prev !== 'orbit') {
      set({ cutawayAmount: Math.min(get().cutawayAmount, 0.2), activeRoomDoorId: null, activeRoomLabel: null });
      get().focusExteriorHero();
    } else if (mode === 'cutaway') {
      set({ cutawayAmount: 0.78 });
      get().focusFloor(get().activeFloor, 'overview');
    } else if (mode === 'interior') {
      set({ cutawayAmount: 0.65 });
      get().focusFloor(get().activeFloor, 'interior');
    } else if (mode === 'walk') {
      set({ cutawayAmount: 0.35 });
      const fy = getFloorY(get().activeFloor);
      const fp = getFloorFootprint(get().activeFloor);
      get().requestCamera(
        [0, fy + 1.7, Math.min(fp.depth * 0.36, 10)],
        [0, fy + 1.6, 0],
        false,
        `${formatFloorCode(get().activeFloor)} Walk Mode`,
      );
      get().pushAlert(
        'WALK-THROUGH ACTIVE',
        'Use WASD / Arrow keys to walk, drag mouse to look around, or click any door to enter rooms.',
        'info',
      );
    }
  },

  setPanMode: (panMode) => set({ panMode }),

  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),

  toggleSignageMode: () => {
    const next: SignageMode = get().signageMode === 'STARK' ? 'AVENGERS' : 'STARK';
    set({ signageMode: next });
    if (get().audioEnabled) playSound('chime');
    get().pushAlert(
      'EXTERIOR SIGNAGE UPDATED',
      next === 'AVENGERS' ? 'Avengers "A" emblem illuminated on upper crown.' : 'Classic S T A R K lettering restored.',
      'success',
    );
  },

  toggleLockdown: () => {
    const next = !get().lockdown;
    set((s) => ({
      lockdown: next,
      ridingLift: next ? null : s.ridingLift,
      lifts: next
        ? Object.fromEntries(
            LIFT_BANK_ORDER.map((id) => [
              id,
              s.lifts[id].map((c) => ({ ...c, moving: false, targetFloor: null, direction: 0, doorOpen: 0 })),
            ]),
          ) as Record<LiftBankId, LiftCarState[]>
        : s.lifts,
    }));
    if (get().audioEnabled) playSound(next ? 'alarm' : 'chime');
    get().pushAlert(
      next ? 'EMERGENCY LOCKDOWN ENGAGED' : 'LOCKDOWN LIFTED',
      next
        ? 'All elevator shafts sealed with red security bars. All transit cars halted immediately.'
        : 'Normal lift operations and clearance protocols restored.',
      next ? 'danger' : 'success',
    );
  },

  toggleCoulsonOverride: () => {
    const next = !get().coulsonOverride;
    set({ coulsonOverride: next });
    if (get().audioEnabled) playSound('chime');
    get().pushAlert(
      next ? 'AGENT COULSON OVERRIDE' : 'OVERRIDE CLEARED',
      next
        ? 'Express Penthouse Lift unlocked for direct access bypassing Floors 2–78.'
        : 'Standard Stark/Avengers express security resumed.',
      next ? 'warning' : 'info',
    );
  },

  setCutawayAmount: (cutawayAmount) => set({ cutawayAmount: Math.max(0, Math.min(1, cutawayAmount)) }),
  setXraySliceHeight: (xraySliceHeight) => set({ xraySliceHeight }),
  setHudCollapsed: (hudCollapsed) => set({ hudCollapsed }),
  setAudioEnabled: (audioEnabled) => set({ audioEnabled }),
  setDirectoryOpen: (directoryOpen) => set({ directoryOpen }),
  setLiftPanelOpen: (liftPanelOpen) => set({ liftPanelOpen }),
  toggleQuinjetHover: () => {
    const next = !get().quinjetHovering;
    set({ quinjetHovering: next });
    if (get().audioEnabled) playSound('whoosh');
    get().pushAlert(
      next ? 'QUINJET VTOL ACTIVE' : 'QUINJET DOCKED',
      next ? 'Landing pad thrusters spooling — Quinjet hovering above Floor 80.' : 'Quinjet secured on Floor 80 cantilevered pad.',
      'info',
    );
  },

  requestCamera: (position, target, instant = false, roomLabel) => {
    set({
      cameraRequest: {
        id: ++cameraSeq,
        position,
        target,
        instant,
        roomLabel,
      },
    });
  },

  focusExteriorHero: () => {
    set({ activeRoomDoorId: null, activeRoomLabel: null });
    get().requestCamera([215, 315, 445], [0, 220, 0], false, 'Midtown Manhattan Exterior');
  },

  focusFloor: (floor, angle = 'overview') => {
    const fy = getFloorY(floor);
    const fp = getFloorFootprint(floor);
    const radius = Math.max(fp.width, fp.depth);
    if (angle === 'interior') {
      get().requestCamera(
        [fp.offsetX + radius * 0.42, fy + 2.5, fp.offsetZ + radius * 0.46],
        [fp.offsetX, fy + 1.35, fp.offsetZ],
        false,
        `${formatFloorCode(floor)} Interior`,
      );
    } else {
      get().requestCamera(
        [fp.offsetX + radius * 1.15, fy + 16, fp.offsetZ + radius * 1.25],
        [fp.offsetX, fy + 1.8, fp.offsetZ],
        false,
        formatFloorCode(floor),
      );
    }
    // Auto bump cutaway slightly so the user can actually see inside the selected floor immediately!
    if (get().cutawayAmount < 0.55) {
      set({ cutawayAmount: 0.72 });
    }
  },

  // Real physical door click:
  // 1st click -> opens door & glides camera INSIDE that room/office/garage/pad!
  // 2nd click -> closes door & glides camera back OUTSIDE!
  toggleDoor: (door) => {
    const state = get();
    const currentlyOpen = Boolean(state.openDoors[door.id]);
    const nextOpen = !currentlyOpen;

    set((s) => ({
      openDoors: { ...s.openDoors, [door.id]: nextOpen },
      activeFloor: door.floor,
      activeRoomDoorId: nextOpen ? door.id : null,
      activeRoomLabel: nextOpen ? door.roomName : null,
      cutawayAmount: Math.max(s.cutawayAmount, door.id.includes('main-entrance') ? 0.25 : 0.65),
    }));

    if (state.audioEnabled) playSound('door');

    const cam = getDoorWorldCamera(door.floor, door, nextOpen);
    get().requestCamera(
      cam.position,
      cam.target,
      false,
      nextOpen ? door.roomName : `${formatFloorCode(door.floor)} Exterior/Corridor`,
    );

    if (nextOpen && door.restricted && !state.coulsonOverride) {
      get().pushAlert(
        `J.A.R.V.I.S. • ${door.label}`,
        `Biometric clearance verified. Entering ${door.roomName}. Click the door again to step outside.`,
        'success',
      );
    } else if (nextOpen) {
      get().pushAlert(
        `ENTERED: ${door.roomName}`,
        `Click "${door.label}" a second time to close and exit back outside.`,
        'info',
      );
    } else {
      get().pushAlert(
        `EXITED: ${door.roomName}`,
        `Door sealed behind you. Click any door to explore another room.`,
        'info',
      );
    }
  },

  exitCurrentRoom: () => {
    const id = get().activeRoomDoorId;
    if (!id) return;
    const f = getFloorDef(get().activeFloor);
    const door = f.doors.find((d) => d.id === id);
    if (door) {
      get().toggleDoor(door);
    } else {
      set({ activeRoomDoorId: null, activeRoomLabel: null });
    }
  },

  commandLift: (bankId, targetFloor, carIndex = 0, boardUser = false) => {
    const state = get();
    const bank = LIFT_BANKS[bankId];

    if (state.lockdown) {
      if (state.audioEnabled) playSound('alarm');
      get().pushAlert(
        'LOCKDOWN ACTIVE',
        'All elevators are sealed under J.A.R.V.I.S. Emergency Lockdown. Disengage Lockdown to resume.',
        'danger',
      );
      return false;
    }

    // Hard-cap Public Lifts at Floor 55 with J.A.R.V.I.S. clearance notice
    if (bankId === 'public' && targetFloor > 55) {
      if (state.audioEnabled) playSound('denied');
      get().pushAlert(
        'ACCESS RESTRICTED — FLOOR 55 CAP',
        'Access Restricted — Corporate Clearance Only. Transfer at Floor 55/56 to R&D Lifts or use Express Lift.',
        'warning',
      );
      return false;
    }

    if (bankId === 'express' && targetFloor > 1 && targetFloor < 79 && !state.coulsonOverride) {
      if (state.audioEnabled) playSound('denied');
      get().pushAlert(
        'EXPRESS BYPASS SHAFT',
        'Private Express Lift bypasses Floors 2–78 nonstop. Select F01 (Hidden Garage) or F79–F93.',
        'warning',
      );
      return false;
    }

    if (!bank.allowedFloors.includes(targetFloor) && !(bankId === 'express' && state.coulsonOverride)) {
      if (state.audioEnabled) playSound('denied');
      get().pushAlert(
        `${bank.shortLabel} RANGE LIMIT`,
        `${bank.name} only services ${formatFloorCode(bank.minFloor)}–${formatFloorCode(bank.maxFloor)}.`,
        'warning',
      );
      return false;
    }

    const cars = state.lifts[bankId];
    const safeIdx = Math.max(0, Math.min(cars.length - 1, carIndex));
    const car = cars[safeIdx];
    const targetY = getFloorY(targetFloor);
    const direction: -1 | 0 | 1 = targetY > car.currentFloorY ? 1 : targetY < car.currentFloorY ? -1 : 0;

    set((s) => ({
      lifts: {
        ...s.lifts,
        [bankId]: s.lifts[bankId].map((c, i) =>
          i === safeIdx
            ? {
                ...c,
                targetFloor,
                moving: direction !== 0,
                direction,
                doorOpen: direction !== 0 ? 0 : 1,
              }
            : c,
        ),
      },
      ridingLift: boardUser ? { bankId, carIndex: safeIdx, targetFloor } : s.ridingLift,
      cutawayAmount: boardUser ? Math.max(s.cutawayAmount, 0.72) : s.cutawayAmount,
    }));

    if (state.audioEnabled) playSound(direction === 0 ? 'ding' : 'chime');

    if (boardUser) {
      get().pushAlert(
        `BOARDING ${bank.shortLabel}`,
        `Heading to ${formatFloorCode(targetFloor)} (${getFloorDef(targetFloor).title}).`,
        'info',
      );
    }
    return true;
  },

  syncLiftCar: (bankId, carIndex, patch) => {
    set((s) => {
      const bankCars = s.lifts[bankId];
      if (!bankCars || !bankCars[carIndex]) return s;
      const nextCars = bankCars.slice();
      nextCars[carIndex] = { ...nextCars[carIndex], ...patch };
      return { lifts: { ...s.lifts, [bankId]: nextCars } };
    });
  },

  stopRiding: () => set({ ridingLift: null }),

  triggerCapacityEasterEgg: (bankId) => {
    if (get().audioEnabled) playSound('denied');
    get().pushAlert(
      'MAX CAPACITY EXCEEDED',
      `Max Capacity Exceeded on ${LIFT_BANKS[bankId].shortLabel} — Take the Stairs! (Only 1,800 concrete steps in Stairwells A–C.)`,
      'warning',
    );
  },
}));
