import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  FLOOR_HEIGHT,
  formatFloorCode,
  getFloorFromY,
  getFloorY,
  getNextFloorDown,
  getNextFloorUp,
  LIFT_BANK_ORDER,
  LIFT_BANKS,
} from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { FloorNumber, LiftBankId } from '../types/tower';
import { playSound } from '../utils/audio';
import { getHazardStripeTexture, getMarbleFloorTexture, getSignageBannerTexture } from '../utils/textures';

interface LiveCar {
  y: number;
  doorOpen: number;
  lastReportedFloor: FloorNumber;
  arrivedFlag: boolean;
}

/**
 * REAL, LUXURY, BRIGHT, CRYSTAL-CLEAR ELEVATOR CABINS + FULL-FLIGHT STAIRWELL:
 * Inside every lift cabin:
 *  - Polished marble floor (hazard steel deck on Freight Lift)
 *  - Brushed titanium & warm wood-accent interior wall paneling + vertical seams
 *  - Wrap-around stainless steel handrails on back & side walls
 *  - Bright interior pointLight (when active/riding — NEVER dark!)
 *  - Crisp live floor readout display (`F01..F93 ▲▼`) mounted above the front doorway
 *  - Physical 3D glowing button control panel on the right interior wall
 *  - Clean twin retracting doors with panoramic clear window slits (no neighbor-shaft clipping!)
 *  - Interactive drag-to-look-around while riding inside the lift!
 */
export const TransitCore: React.FC = () => {
  const { camera, gl } = useThree();
  const lockdown = useTowerStore((s) => s.lockdown);
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const ridingLift = useTowerStore((s) => s.ridingLift);
  const setLiftPanelOpen = useTowerStore((s) => s.setLiftPanelOpen);
  const setActiveFloor = useTowerStore((s) => s.setActiveFloor);
  const commandLift = useTowerStore((s) => s.commandLift);

  const carRefs = useRef<Record<string, THREE.Group | null>>({});
  const doorLRefs = useRef<Record<string, THREE.Group | null>>({});
  const doorRRefs = useRef<Record<string, THREE.Group | null>>({});
  const barGroupRef = useRef<THREE.Group>(null);
  const liveCarsRef = useRef<Record<string, LiveCar>>({});
  const lastSyncRef = useRef(0);

  // Interactive mouse-look yaw & pitch while riding inside the lift
  const lookRef = useRef({ yaw: 0, pitch: -0.04, dragging: false, lastX: 0, lastY: 0 });

  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const marbleTex = useMemo(() => getMarbleFloorTexture(), []);
  const floorSignTex = useMemo(
    () => getSignageBannerTexture(`STAIR A • ${formatFloorCode(activeFloor)}`, '#1e293b', '#f59e0b'),
    [activeFloor],
  );
  const cabFloorBannerTex = useMemo(() => {
    const code = formatFloorCode(activeFloor);
    const label = lockdown ? 'LOCKDOWN' : `${code}  STARK TOWER`;
    return getSignageBannerTexture(label, '#041224', lockdown ? '#ef4444' : '#38bdf8');
  }, [activeFloor, lockdown]);

  // Drag-to-look inside the lift cabin (pointer events on WebGL canvas)
  useEffect(() => {
    const el = gl.domElement;
    const onDown = (e: PointerEvent) => {
      if (!useTowerStore.getState().ridingLift) return;
      lookRef.current.dragging = true;
      lookRef.current.lastX = e.clientX;
      lookRef.current.lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!lookRef.current.dragging || !useTowerStore.getState().ridingLift) return;
      const dx = e.clientX - lookRef.current.lastX;
      const dy = e.clientY - lookRef.current.lastY;
      lookRef.current.lastX = e.clientX;
      lookRef.current.lastY = e.clientY;
      lookRef.current.yaw = Math.max(-1.35, Math.min(1.35, lookRef.current.yaw - dx * 0.005));
      lookRef.current.pitch = Math.max(-0.55, Math.min(0.65, lookRef.current.pitch - dy * 0.004));
    };
    const onUp = () => {
      lookRef.current.dragging = false;
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [gl]);

  // Recenter view straight out doorway when boarding a lift
  useEffect(() => {
    if (ridingLift) {
      lookRef.current.yaw = 0;
      lookRef.current.pitch = -0.04;
    }
  }, [ridingLift]);

  // Initialize imperative state map once
  useEffect(() => {
    const s = useTowerStore.getState();
    for (const bankId of LIFT_BANK_ORDER) {
      s.lifts[bankId].forEach((c, idx) => {
        const key = `${bankId}-${idx}`;
        if (!liveCarsRef.current[key]) {
          liveCarsRef.current[key] = {
            y: c.currentFloorY,
            doorOpen: c.doorOpen,
            lastReportedFloor: c.currentFloor,
            arrivedFlag: false,
          };
        }
      });
    }
  }, []);

  // Exact building-code stair flight math (12+12 solid steps across 4.6 m floor height)
  const halfRise = FLOOR_HEIGHT / 2;
  const steps = 12;
  const stepRise = halfRise / steps;
  const stepRun = 0.3;
  const flightRun = steps * stepRun;
  const flightLen = Math.hypot(flightRun, halfRise);
  const flightAngle = Math.atan2(halfRise, flightRun);

  useFrame(({ clock }, delta) => {
    const state = useTowerStore.getState();
    const dt = Math.min(delta, 0.05);
    const shouldSync = clock.elapsedTime - lastSyncRef.current > 0.12;
    if (shouldSync) lastSyncRef.current = clock.elapsedTime;

    for (const bankId of LIFT_BANK_ORDER) {
      const bank = LIFT_BANKS[bankId];
      const storeCars = state.lifts[bankId];

      storeCars.forEach((storeCar, carIdx) => {
        const key = `${bankId}-${carIdx}`;
        let live = liveCarsRef.current[key];
        if (!live) {
          live = {
            y: storeCar.currentFloorY,
            doorOpen: storeCar.doorOpen,
            lastReportedFloor: storeCar.currentFloor,
            arrivedFlag: false,
          };
          liveCarsRef.current[key] = live;
        }

        const isMoving = !state.lockdown && storeCar.targetFloor !== null;
        if (isMoving && storeCar.targetFloor !== null) {
          const targetY = getFloorY(storeCar.targetFloor);
          const diff = targetY - live.y;

          if (Math.abs(diff) > 0.06) {
            if (live.doorOpen > 0.02) {
              live.doorOpen = Math.max(0, live.doorOpen - dt * 2.2);
            } else {
              const speed = Math.min(bank.speedMetersPerSec, Math.max(2.2, Math.abs(diff) * 1.4));
              live.y += Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
            }
            live.arrivedFlag = false;
          } else {
            live.y = targetY;
            live.doorOpen = Math.min(1, live.doorOpen + dt * 2.0);
            if (!live.arrivedFlag) {
              live.arrivedFlag = true;
              const destFloor = storeCar.targetFloor;
              state.syncLiftCar(bankId, carIdx, {
                currentFloorY: targetY,
                currentFloor: destFloor,
                targetFloor: null,
                moving: false,
                direction: 0,
                doorOpen: 1,
              });
              if (state.ridingLift && state.ridingLift.bankId === bankId && state.ridingLift.carIndex === carIdx) {
                if (state.audioEnabled) playSound('ding');
                useTowerStore.setState({ activeFloor: destFloor });
                state.pushAlert(
                  `ARRIVED • ${formatFloorCode(destFloor)}`,
                  `${bank.name} doors open at ${formatFloorCode(destFloor)}.`,
                  'success',
                );
              }
            }
          }
        } else if (!state.lockdown) {
          const isRiderHere = state.ridingLift?.bankId === bankId && state.ridingLift?.carIndex === carIdx;
          const atActive = Math.abs(live.y - getFloorY(state.activeFloor)) < 0.25;
          live.doorOpen = THREE.MathUtils.lerp(live.doorOpen, atActive || isRiderHere ? 1 : 0, dt * 3.6);
        } else {
          live.doorOpen = Math.max(0, live.doorOpen - dt * 6);
        }

        const carObj = carRefs.current[key];
        if (carObj) carObj.position.y = live.y;

        // Clean pocket retraction: shrink door width down into jamb edge so it NEVER pokes into neighbor lift!
        const dl = doorLRefs.current[key];
        const dr = doorRRefs.current[key];
        const leafScale = Math.max(0.06, 1 - live.doorOpen * 0.94);
        const halfDoor = bank.carWidth * 0.49;
        if (dl) {
          dl.scale.x = leafScale;
          dl.position.x = -halfDoor + (halfDoor * 0.5) * leafScale;
        }
        if (dr) {
          dr.scale.x = leafScale;
          dr.position.x = halfDoor - (halfDoor * 0.5) * leafScale;
        }

        const floorNow = getFloorFromY(live.y);
        if (shouldSync && (floorNow !== live.lastReportedFloor || isMoving)) {
          live.lastReportedFloor = floorNow;
          state.syncLiftCar(bankId, carIdx, {
            currentFloorY: live.y,
            currentFloor: floorNow,
            doorOpen: live.doorOpen,
            moving:
              isMoving &&
              Math.abs((storeCar.targetFloor !== null ? getFloorY(storeCar.targetFloor) : live.y) - live.y) > 0.1,
          });
        }

        // Exact locked eye position inside cabin + smooth drag-to-look yaw/pitch!
        if (state.ridingLift && state.ridingLift.bankId === bankId && state.ridingLift.carIndex === carIdx) {
          const cDef = bank.cars[carIdx];
          const baseYaw = cDef.facing === 'east' ? Math.PI / 2 : cDef.facing === -1 ? Math.PI : 0;
          const dirX = Math.sin(baseYaw);
          const dirZ = Math.cos(baseYaw);
          const eyeX = cDef.x - dirX * (bank.carDepth * 0.34);
          const eyeZ = cDef.z - dirZ * (bank.carDepth * 0.34);
          camera.position.set(eyeX, live.y + 1.82, eyeZ);

          const totalYaw = baseYaw + lookRef.current.yaw;
          const lookDist = 12;
          const pitch = lookRef.current.pitch;
          camera.lookAt(
            eyeX + Math.sin(totalYaw) * Math.cos(pitch) * lookDist,
            live.y + 1.82 + Math.sin(pitch) * lookDist,
            eyeZ + Math.cos(totalYaw) * Math.cos(pitch) * lookDist,
          );
          if (state.activeFloor !== floorNow) {
            useTowerStore.setState({ activeFloor: floorNow });
          }
        }
      });
    }

    if (barGroupRef.current) {
      barGroupRef.current.children.forEach((child, idx) => {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (m && m.emissiveIntensity !== undefined) {
          m.emissiveIntensity = 1.4 + Math.sin(clock.elapsedTime * 6 + idx) * 1.0;
        }
      });
    }
  });

  const activeY = getFloorY(activeFloor);
  const upFloor = getNextFloorUp(activeFloor);
  const downFloor = getNextFloorDown(activeFloor);

  return (
    <group name="central-transit-core">
      {/* === REAL FULL-FLIGHT ARCHITECTURAL CONCRETE STAIRWELL A === */}
      <group position={[-10.5, activeY, -1.0]} name="realistic-stairwell">
        <mesh position={[-2.05, FLOOR_HEIGHT / 2, 0]} receiveShadow>
          <boxGeometry args={[0.22, FLOOR_HEIGHT, 6.2]} />
          <meshStandardMaterial color="#64748b" roughness={0.86} />
        </mesh>
        <mesh position={[0, FLOOR_HEIGHT / 2, -2.95]} receiveShadow>
          <boxGeometry args={[4.1, FLOOR_HEIGHT, 0.22]} />
          <meshStandardMaterial color="#475569" roughness={0.88} />
        </mesh>
        <mesh position={[-1.92, 2.75, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.8, 0.72]} />
          <meshStandardMaterial map={floorSignTex} />
        </mesh>
        <mesh position={[0, 0.08, 2.0]} receiveShadow>
          <boxGeometry args={[3.8, 0.16, 1.8]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.8} />
        </mesh>
        <mesh position={[0, halfRise - 0.09, -2.05]} receiveShadow>
          <boxGeometry args={[3.8, 0.18, 1.7]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.8} />
        </mesh>

        {/* Lower 12 solid interlocking steps + steel stringers + vertical balusters + handrails */}
        <group position={[-0.9, 0, 1.8]}>
          {[-0.76, 0.76].map((sx) => (
            <group key={`ls-${sx}`} position={[sx, 0, 0]}>
              <mesh position={[0, halfRise / 2 - 0.08, -flightRun / 2]} rotation={[flightAngle, 0, 0]}>
                <boxGeometry args={[0.1, 0.28, flightLen]} />
                <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.32} />
              </mesh>
              <mesh position={[0, halfRise / 2 + 0.96, -flightRun / 2]} rotation={[flightAngle, 0, 0]}>
                <boxGeometry args={[0.06, 0.06, flightLen]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          ))}
          {Array.from({ length: steps }, (_, i) => {
            const z = -(i + 0.5) * stepRun;
            const yTop = (i + 1) * stepRise;
            return (
              <React.Fragment key={`l-${i}`}>
                <mesh position={[0, yTop - stepRise * 0.5, z]} receiveShadow>
                  <boxGeometry args={[1.48, stepRise, stepRun + 0.02]} />
                  <meshStandardMaterial color={i % 2 === 0 ? '#cbd5e1' : '#b8c4d0'} roughness={0.78} />
                </mesh>
                {i % 2 === 0 && (
                  <>
                    <mesh position={[-0.76, yTop + 0.48, z]}>
                      <cylinderGeometry args={[0.022, 0.022, 0.96, 6]} />
                      <meshStandardMaterial color="#334155" metalness={0.8} />
                    </mesh>
                    <mesh position={[0.76, yTop + 0.48, z]}>
                      <cylinderGeometry args={[0.022, 0.022, 0.96, 6]} />
                      <meshStandardMaterial color="#334155" metalness={0.8} />
                    </mesh>
                  </>
                )}
              </React.Fragment>
            );
          })}
        </group>

        {/* Upper 12 solid interlocking steps */}
        <group position={[0.9, halfRise, -1.8]}>
          {[-0.76, 0.76].map((sx) => (
            <group key={`us-${sx}`} position={[sx, 0, 0]}>
              <mesh position={[0, halfRise / 2 - 0.08, flightRun / 2]} rotation={[-flightAngle, 0, 0]}>
                <boxGeometry args={[0.1, 0.28, flightLen]} />
                <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.32} />
              </mesh>
              <mesh position={[0, halfRise / 2 + 0.96, flightRun / 2]} rotation={[-flightAngle, 0, 0]}>
                <boxGeometry args={[0.06, 0.06, flightLen]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          ))}
          {Array.from({ length: steps }, (_, i) => {
            const z = (i + 0.5) * stepRun;
            const yTop = (i + 1) * stepRise;
            return (
              <React.Fragment key={`u-${i}`}>
                <mesh position={[0, yTop - stepRise * 0.5, z]} receiveShadow>
                  <boxGeometry args={[1.48, stepRise, stepRun + 0.02]} />
                  <meshStandardMaterial color={i % 2 === 0 ? '#cbd5e1' : '#b8c4d0'} roughness={0.78} />
                </mesh>
                {i % 2 === 0 && (
                  <>
                    <mesh position={[-0.76, yTop + 0.48, z]}>
                      <cylinderGeometry args={[0.022, 0.022, 0.96, 6]} />
                      <meshStandardMaterial color="#334155" metalness={0.8} />
                    </mesh>
                    <mesh position={[0.76, yTop + 0.48, z]}>
                      <cylinderGeometry args={[0.022, 0.022, 0.96, 6]} />
                      <meshStandardMaterial color="#334155" metalness={0.8} />
                    </mesh>
                  </>
                )}
              </React.Fragment>
            );
          })}
        </group>

        <mesh position={[0, FLOOR_HEIGHT - 0.14, 0]}>
          <boxGeometry args={[2.2, 0.08, 0.3]} />
          <meshStandardMaterial color="#fef9c3" emissive="#fde68a" emissiveIntensity={1.1} />
        </mesh>
        <pointLight position={[0, 3.6, 0]} color="#fff7e6" intensity={14} distance={14} />

        {!ridingLift && (
          <Html position={[0, 2.55, 2.65]} center distanceFactor={28}>
            <div className="flex flex-col gap-1 bg-slate-950/92 border border-amber-400/75 rounded-lg p-1.5 shadow-xl">
              <span className="text-[10px] font-display text-amber-300 text-center whitespace-nowrap">
                STAIR A • {formatFloorCode(activeFloor)}
              </span>
              <div className="flex gap-1">
                {activeFloor < 93 && (
                  <button
                    type="button"
                    onClick={() => setActiveFloor(upFloor, true)}
                    className="px-2 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500/50 text-amber-50 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    ▲ Up {formatFloorCode(upFloor)}
                  </button>
                )}
                {activeFloor > -3 && (
                  <button
                    type="button"
                    onClick={() => setActiveFloor(downFloor, true)}
                    className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-50 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    ▼ Down {formatFloorCode(downFloor)}
                  </button>
                )}
              </div>
            </div>
          </Html>
        )}
      </group>

      {/* === 5 LUXURY HOLLOW WALK-IN ELEVATOR BANKS === */}
      {LIFT_BANK_ORDER.map((bankId: LiftBankId) => {
        const bank = LIFT_BANKS[bankId];
        const shaftMinY = getFloorY(bank.minFloor);
        const shaftMaxY = getFloorY(bank.maxFloor) + FLOOR_HEIGHT;
        const shaftH = shaftMaxY - shaftMinY;
        const shaftColor = lockdown ? '#ef4444' : bank.color;

        return (
          <group key={bankId}>
            {bank.cars.map((carDef, idx) => {
              const key = `${bankId}-${idx}`;
              const isRidden = ridingLift?.bankId === bankId && ridingLift?.carIndex === idx;
              const rotY = carDef.facing === 'east' ? Math.PI / 2 : carDef.facing === -1 ? Math.PI : 0;
              const cw = bank.carWidth;
              const ch = bank.carHeight;
              const cd = bank.carDepth;

              return (
                <group key={key}>
                  {/* Clean vertical steel guide rails */}
                  {[-1, 1].map((railSide) => (
                    <mesh
                      key={railSide}
                      position={[
                        carDef.x + (carDef.facing === 'east' ? 0 : railSide * (cw / 2 + 0.12)),
                        shaftMinY + shaftH / 2,
                        carDef.z + (carDef.facing === 'east' ? railSide * (cd / 2 + 0.12) : 0),
                      ]}
                    >
                      <boxGeometry args={[0.09, shaftH, 0.09]} />
                      <meshStandardMaterial color={shaftColor} emissive={shaftColor} emissiveIntensity={lockdown ? 1.5 : 0.4} />
                    </mesh>
                  ))}

                  {/* Luxury Spacious Walk-In Elevator Cabin */}
                  <group
                    ref={(el) => {
                      carRefs.current[key] = el;
                    }}
                    position={[carDef.x, getFloorY(bank.minFloor), carDef.z]}
                    rotation={[0, rotY, 0]}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLiftPanelOpen(true);
                    }}
                  >
                    {/* Polished Marble Floor (or hazard deck on Freight Lift) */}
                    <mesh position={[0, 0.08, 0]}>
                      <boxGeometry args={[cw, 0.16, cd]} />
                      <meshStandardMaterial
                        map={bank.freight ? undefined : marbleTex}
                        color={bank.freight ? '#475569' : '#e2e8f0'}
                        roughness={bank.freight ? 0.65 : 0.25}
                        metalness={bank.freight ? 0.4 : 0.12}
                      />
                    </mesh>
                    {/* Bright Recessed Ceiling Canopy + Accent Light Halo */}
                    <mesh position={[0, ch, 0]}>
                      <boxGeometry args={[cw, 0.18, cd]} />
                      <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.28} />
                    </mesh>
                    <mesh position={[0, ch - 0.11, 0]}>
                      <boxGeometry args={[cw * 0.78, 0.05, cd * 0.78]} />
                      <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={1.15} />
                    </mesh>
                    {/* Crisp Interior Wall Panels (warm architectural metallic contrast — NEVER dark!) */}
                    <mesh position={[0, ch / 2, -cd / 2 + 0.05]}>
                      <boxGeometry args={[cw, ch, 0.08]} />
                      <meshStandardMaterial color={bank.freight ? '#3f4b5b' : '#475569'} metalness={0.55} roughness={0.35} />
                    </mesh>
                    {[-1, 1].map((side) => (
                      <group key={side}>
                        <mesh position={[side * (cw / 2 - 0.05), ch / 2, 0]}>
                          <boxGeometry args={[0.08, ch, cd]} />
                          <meshStandardMaterial color={bank.freight ? '#374151' : '#3d4c61'} metalness={0.48} roughness={0.38} />
                        </mesh>
                        {/* Warm accent wall molding trim */}
                        <mesh position={[side * (cw / 2 - 0.1), 1.9, 0]}>
                          <boxGeometry args={[0.03, 0.08, cd * 0.86]} />
                          <meshStandardMaterial color={shaftColor} emissive={shaftColor} emissiveIntensity={0.65} />
                        </mesh>
                        {/* Side wrap-around stainless steel handrail */}
                        <mesh position={[side * (cw / 2 - 0.18), 1.02, 0]}>
                          <boxGeometry args={[0.05, 0.05, cd * 0.72]} />
                          <meshStandardMaterial color="#f1f5f9" metalness={0.92} roughness={0.18} />
                        </mesh>
                      </group>
                    ))}
                    {/* Rear stainless steel handrail */}
                    <mesh position={[0, 1.02, -cd / 2 + 0.18]}>
                      <boxGeometry args={[cw * 0.82, 0.05, 0.05]} />
                      <meshStandardMaterial color="#f1f5f9" metalness={0.92} roughness={0.18} />
                    </mesh>

                    {/* Brushed-Metal Door Header & Live Floor Readout INSIDE above doorway! */}
                    <mesh position={[0, ch - 0.34, cd / 2 - 0.02]} rotation={[0, Math.PI, 0]}>
                      <planeGeometry args={[cw * 0.78, 0.36]} />
                      <meshStandardMaterial map={cabFloorBannerTex} emissive={shaftColor} emissiveIntensity={0.35} />
                    </mesh>
                    {/* Crisp Door Jamb Frame */}
                    {[-1, 1].map((side) => (
                      <mesh key={`j-${side}`} position={[side * (cw / 2 - 0.08), ch / 2, cd / 2 - 0.04]}>
                        <boxGeometry args={[0.16, ch, 0.14]} />
                        <meshStandardMaterial color="#0f172a" metalness={0.86} roughness={0.25} />
                      </mesh>
                    ))}

                    {/* Physical 3D Illuminated Button Panel on RIGHT Interior Wall */}
                    <group position={[cw / 2 - 0.11, 1.38, cd * 0.28]} rotation={[0, -Math.PI / 2, 0]}>
                      <mesh>
                        <boxGeometry args={[0.38, 1.15, 0.04]} />
                        <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
                      </mesh>
                      {Array.from({ length: 6 }, (_, b) => {
                        const row = Math.floor(b / 2);
                        const col = b % 2;
                        return (
                          <mesh key={b} position={[-0.08 + col * 0.16, 0.32 - row * 0.2, 0.03]}>
                            <cylinderGeometry args={[0.042, 0.042, 0.02, 12]} />
                            <meshStandardMaterial
                              color={b === 5 ? '#ef4444' : '#7dd3fc'}
                              emissive={b === 5 ? '#ef4444' : shaftColor}
                              emissiveIntensity={1.2}
                            />
                          </mesh>
                        );
                      })}
                    </group>

                    {/* Dedicated bright interior pointLight ONLY on the ridden cabin (zero GPU bloat, crisp bright interior!) */}
                    {isRidden && (
                      <pointLight position={[0, ch - 0.45, 0.15]} color="#f8fafc" intensity={18} distance={10} />
                    )}

                    {/* Freight Lift Cargo Detail */}
                    {bank.freight && (
                      <>
                        <mesh position={[0, 0.32, cd / 2 + 0.04]}>
                          <planeGeometry args={[cw * 0.9, 0.42]} />
                          <meshStandardMaterial map={hazardTex} />
                        </mesh>
                        <mesh position={[-1.0, 0.72, -0.7]}>
                          <boxGeometry args={[1.15, 1.15, 1.15]} />
                          <meshStandardMaterial color="#b45309" roughness={0.68} />
                        </mesh>
                        <mesh position={[0.95, 0.56, -0.7]}>
                          <boxGeometry args={[1.05, 0.85, 1.2]} />
                          <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.35} />
                        </mesh>
                      </>
                    )}

                    {/* Retracting Twin Doors with Panoramic Clear Viewing Window Strips! */}
                    <group
                      ref={(el) => {
                        doorLRefs.current[key] = el;
                      }}
                      position={[-cw * 0.245, ch / 2 - 0.08, cd / 2 + 0.01]}
                    >
                      <mesh>
                        <boxGeometry args={[cw * 0.49, ch - 0.28, 0.05]} />
                        <meshStandardMaterial
                          color={bank.freight ? '#475569' : '#334155'}
                          transparent
                          opacity={bank.glass ? 0.26 : 0.72}
                          metalness={0.72}
                          roughness={0.26}
                        />
                      </mesh>
                      {/* Clean glowing door edge strip */}
                      <mesh position={[cw * 0.22, 0, 0.03]}>
                        <boxGeometry args={[0.04, ch - 0.36, 0.03]} />
                        <meshStandardMaterial color={shaftColor} emissive={shaftColor} emissiveIntensity={0.85} />
                      </mesh>
                    </group>
                    <group
                      ref={(el) => {
                        doorRRefs.current[key] = el;
                      }}
                      position={[cw * 0.245, ch / 2 - 0.08, cd / 2 + 0.01]}
                    >
                      <mesh>
                        <boxGeometry args={[cw * 0.49, ch - 0.28, 0.05]} />
                        <meshStandardMaterial
                          color={bank.freight ? '#475569' : '#334155'}
                          transparent
                          opacity={bank.glass ? 0.26 : 0.72}
                          metalness={0.72}
                          roughness={0.26}
                        />
                      </mesh>
                      <mesh position={[-cw * 0.22, 0, 0.03]}>
                        <boxGeometry args={[0.04, ch - 0.36, 0.03]} />
                        <meshStandardMaterial color={shaftColor} emissive={shaftColor} emissiveIntensity={0.85} />
                      </mesh>
                    </group>
                  </group>
                </group>
              );
            })}
          </group>
        );
      })}

      {/* Quick Call Lift button hidden while riding so the doorway view is 100% unobstructed */}
      {!ridingLift && (
        <Html position={[0.4, activeY + 2.95, 4.9]} center distanceFactor={34}>
          <button
            type="button"
            onClick={() => {
              setLiftPanelOpen(true);
              commandLift(
                activeFloor > 78 ? 'express' : activeFloor > 55 ? 'restricted' : activeFloor < 1 ? 'freight' : 'public',
                activeFloor,
                0,
                false,
              );
            }}
            className="px-2.5 py-1 rounded bg-slate-950/92 hover:bg-cyan-900/90 border border-cyan-400/75 text-[10px] font-display text-cyan-200 whitespace-nowrap cursor-pointer shadow-xl"
          >
            ▲▼ CALL / RIDE LIFT ({formatFloorCode(activeFloor)})
          </button>
        </Html>
      )}

      {/* Emergency Lockdown Red Security Bars */}
      {lockdown && (
        <group ref={barGroupRef} position={[0, activeY + 2.1, 4.5]}>
          {[-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((bx, i) => (
            <mesh key={i} position={[bx, 0, 0]}>
              <boxGeometry args={[0.2, 3.8, 0.2]} />
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.8} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
