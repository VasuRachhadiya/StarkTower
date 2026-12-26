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
  TOWER_APEX_Y,
} from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { FloorNumber, LiftBankId } from '../types/tower';
import { playSound } from '../utils/audio';
import { getHazardStripeTexture, getSignageBannerTexture } from '../utils/textures';

interface LiveCar {
  y: number;
  doorOpen: number;
  lastReportedFloor: FloorNumber;
  arrivedFlag: boolean;
}

/**
 * REAL, CRYSTAL-CLEAR, ARCHITECTURAL TRANSIT CORE (ZERO blur, ZERO transparent haze box!):
 * 1. 5 spacious hollow walk-in elevator cabins (solid floor, crisp walls, LED ceiling, handrail, sliding twin doors)
 *    - Exact locked eye-level camera inside cabin while riding (ZERO lerp wall clipping or blur!)
 *    - Works cleanly with new interactive in-cab keypad (`LiftCabinOverlay.tsx`)!
 * 2. Real full-flight architectural concrete Stairwell A on active floor:
 *    - 12 solid interlocking lower risers/treads (y=0 → mid-landing y=2.3m)
 *    - 12 solid interlocking upper risers/treads (mid-landing y=2.3m → next floor y=4.6m)
 *    - Diagonal steel side stringers mathematically aligned along `atan2(rise, run)`
 *    - Real vertical steel balusters connecting every 2nd step up to continuous diagonal handrails!
 *    - Painted concrete walls, crisp FLOOR XX plaque, bright ceiling light, Climb Up / Walk Down controls!
 */
export const TransitCore: React.FC = () => {
  const { camera } = useThree();
  const lockdown = useTowerStore((s) => s.lockdown);
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const setLiftPanelOpen = useTowerStore((s) => s.setLiftPanelOpen);
  const setActiveFloor = useTowerStore((s) => s.setActiveFloor);
  const commandLift = useTowerStore((s) => s.commandLift);

  const carRefs = useRef<Record<string, THREE.Group | null>>({});
  const doorLRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const doorRRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const barGroupRef = useRef<THREE.Group>(null);
  const liveCarsRef = useRef<Record<string, LiveCar>>({});
  const lastSyncRef = useRef(0);

  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const floorSignTex = useMemo(
    () => getSignageBannerTexture(`STAIR A • ${formatFloorCode(activeFloor)}`, '#1e293b', '#f59e0b'),
    [activeFloor],
  );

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

  // Exact real stair geometry math: 12 steps per flight, half floor = 2.3 m rise, 3.6 m run
  const halfRise = FLOOR_HEIGHT / 2; // 2.3 m
  const steps = 12;
  const stepRise = halfRise / steps; // ~0.1917 m (real building code riser!)
  const stepRun = 0.3; // 30 cm tread depth (real building code run!)
  const flightRun = steps * stepRun; // 3.6 m
  const flightLen = Math.hypot(flightRun, halfRise); // ~4.27 m
  const flightAngle = Math.atan2(halfRise, flightRun); // exact slope radians!

  // Smooth 60fps imperative lift physics + EXACT locked inside-cab camera (zero blur, zero lag-clip!)
  useFrame(({ clock }, delta) => {
    const state = useTowerStore.getState();
    const dt = Math.min(delta, 0.05);
    const shouldSync = clock.elapsedTime - lastSyncRef.current > 0.14;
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
              live.doorOpen = Math.max(0, live.doorOpen - dt * 4.2);
            } else {
              const speed = Math.min(bank.speedMetersPerSec, Math.max(8, Math.abs(diff) * 3.8));
              live.y += Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
            }
            live.arrivedFlag = false;
          } else {
            live.y = targetY;
            live.doorOpen = Math.min(1, live.doorOpen + dt * 3.5);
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
          // Keep doors open if parked at active floor or while riding stationary
          const isRiderHere =
            state.ridingLift?.bankId === bankId && state.ridingLift?.carIndex === carIdx;
          const atActive = Math.abs(live.y - getFloorY(state.activeFloor)) < 0.25;
          live.doorOpen = THREE.MathUtils.lerp(live.doorOpen, atActive || isRiderHere ? 1 : 0, dt * 3.6);
        } else {
          live.doorOpen = Math.max(0, live.doorOpen - dt * 6);
        }

        const carObj = carRefs.current[key];
        if (carObj) carObj.position.y = live.y;

        const slide = live.doorOpen * (bank.carWidth * 0.27);
        const dl = doorLRefs.current[key];
        const dr = doorRRefs.current[key];
        if (dl) dl.position.x = -bank.carWidth * 0.24 - slide;
        if (dr) dr.position.x = bank.carWidth * 0.24 + slide;

        const floorNow = getFloorFromY(live.y);
        if (shouldSync && (floorNow !== live.lastReportedFloor || isMoving)) {
          live.lastReportedFloor = floorNow;
          state.syncLiftCar(bankId, carIdx, {
            currentFloorY: live.y,
            currentFloor: floorNow,
            doorOpen: live.doorOpen,
            moving: isMoving && Math.abs((storeCar.targetFloor !== null ? getFloorY(storeCar.targetFloor) : live.y) - live.y) > 0.1,
          });
        }

        // Exact locked eye-position INSIDE the cabin looking cleanly OUT the wide doors (ZERO clipping/blur!)
        if (state.ridingLift && state.ridingLift.bankId === bankId && state.ridingLift.carIndex === carIdx) {
          const cDef = bank.cars[carIdx];
          const dirX = cDef.facing === 'east' ? 1 : 0;
          const dirZ = cDef.facing === 'east' ? 0 : cDef.facing;
          // Stand near rear wall looking forward straight out through the doors onto the tower floors & Manhattan skyline!
          const eyeX = cDef.x - dirX * (bank.carDepth * 0.28);
          const eyeZ = cDef.z - dirZ * (bank.carDepth * 0.28);
          camera.position.set(eyeX, live.y + 1.85, eyeZ);
          camera.lookAt(cDef.x + dirX * 16, live.y + 1.65, cDef.z + dirZ * 16);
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
  const shaftSpanMin = getFloorY(-3);
  const shaftSpanH = TOWER_APEX_Y - shaftSpanMin;

  return (
    <group name="central-transit-core">
      {/* === SOLID ARCHITECTURAL STAIRWELL A ON ACTIVE FLOOR (12+12 INTERLOCKING STEPS, STRINGERS, BALUSTERS, HANDRAILS!) === */}
      <group position={[-10.5, activeY, -1.0]} name="realistic-stairwell">
        {/* Concrete back & side walls enclosing the stairwell */}
        <mesh position={[-2.05, FLOOR_HEIGHT / 2, 0]} receiveShadow>
          <boxGeometry args={[0.22, FLOOR_HEIGHT, 6.2]} />
          <meshStandardMaterial color="#64748b" roughness={0.86} />
        </mesh>
        <mesh position={[0, FLOOR_HEIGHT / 2, -2.95]} receiveShadow>
          <boxGeometry args={[4.1, FLOOR_HEIGHT, 0.22]} />
          <meshStandardMaterial color="#475569" roughness={0.88} />
        </mesh>
        {/* Crisp wall-mounted Floor Signage Plaque */}
        <mesh position={[-1.92, 2.75, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.8, 0.72]} />
          <meshStandardMaterial map={floorSignTex} />
        </mesh>

        {/* Bottom concrete landing slab */}
        <mesh position={[0, 0.08, 2.0]} receiveShadow>
          <boxGeometry args={[3.8, 0.16, 1.8]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.8} />
        </mesh>
        {/* Full solid concrete mid-level landing at exact y = 2.3 m */}
        <mesh position={[0, halfRise - 0.09, -2.05]} receiveShadow>
          <boxGeometry args={[3.8, 0.18, 1.7]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.8} />
        </mesh>

        {/* LOWER FLIGHT: 12 solid interlocking steps rising cleanly from y=0 -> y=2.3 m */}
        <group position={[-0.9, 0, 1.8]}>
          {/* Steel diagonal side stringers aligned along exact atan2 slope */}
          {[-0.76, 0.76].map((sx) => (
            <group key={`ls-${sx}`} position={[sx, 0, 0]}>
              <mesh position={[0, halfRise / 2 - 0.08, -flightRun / 2]} rotation={[flightAngle, 0, 0]}>
                <boxGeometry args={[0.1, 0.28, flightLen]} />
                <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.32} />
              </mesh>
              {/* Continuous steel handrail aligned identically to stair slope */}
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
                {/* Solid tread + closed riser block sitting down cleanly to previous step */}
                <mesh position={[0, yTop - stepRise * 0.5, z]} receiveShadow>
                  <boxGeometry args={[1.48, stepRise, stepRun + 0.02]} />
                  <meshStandardMaterial color={i % 2 === 0 ? '#cbd5e1' : '#b8c4d0'} roughness={0.78} />
                </mesh>
                {/* Vertical balusters connecting every 2nd step up to handrail */}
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

        {/* UPPER FLIGHT: 12 solid interlocking steps rising cleanly from mid-landing y=2.3 -> next floor y=4.6 m */}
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

        {/* Warm bright stairwell lighting */}
        <mesh position={[0, FLOOR_HEIGHT - 0.14, 0]}>
          <boxGeometry args={[2.2, 0.08, 0.3]} />
          <meshStandardMaterial color="#fef9c3" emissive="#fde68a" emissiveIntensity={1.1} />
        </mesh>
        <pointLight position={[0, 3.6, 0]} color="#fff7e6" intensity={14} distance={14} />

        {/* Interactive Climb Up / Walk Down Floor Controls on Landing */}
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
      </group>

      {/* === 5 SPACIOUS HOLLOW WALK-IN ELEVATOR BANKS (CRYSTAL SHARP, ZERO HAZE!) === */}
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
              const rotY = carDef.facing === 'east' ? Math.PI / 2 : carDef.facing === -1 ? Math.PI : 0;
              const cw = bank.carWidth;
              const ch = bank.carHeight;
              const cd = bank.carDepth;

              return (
                <group key={key}>
                  {/* Clean crisp vertical steel guide rails only (no blurry shaft box!) */}
                  {[-1, 1].map((railSide) => (
                    <mesh
                      key={railSide}
                      position={[
                        carDef.x + (carDef.facing === 'east' ? 0 : railSide * (cw / 2 + 0.14)),
                        shaftMinY + shaftH / 2,
                        carDef.z + (carDef.facing === 'east' ? railSide * (cd / 2 + 0.14) : 0),
                      ]}
                    >
                      <boxGeometry args={[0.1, shaftH, 0.1]} />
                      <meshStandardMaterial color={shaftColor} emissive={shaftColor} emissiveIntensity={lockdown ? 1.5 : 0.4} />
                    </mesh>
                  ))}

                  {/* Hollow Walk-In Spacious Lift Cabin */}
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
                    {/* Solid Floor Slab */}
                    <mesh position={[0, 0.08, 0]}>
                      <boxGeometry args={[cw, 0.16, cd]} />
                      <meshStandardMaterial color={bank.freight ? '#475569' : '#d1d5db'} roughness={0.42} metalness={0.35} />
                    </mesh>
                    {/* Solid Ceiling + Bright Warm Cabin Light */}
                    <mesh position={[0, ch, 0]}>
                      <boxGeometry args={[cw, 0.18, cd]} />
                      <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.28} />
                    </mesh>
                    <mesh position={[0, ch - 0.12, 0]}>
                      <boxGeometry args={[cw * 0.72, 0.06, cd * 0.72]} />
                      <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={0.95} />
                    </mesh>
                    {/* Back Wall */}
                    <mesh position={[0, ch / 2, -cd / 2 + 0.06]}>
                      <boxGeometry args={[cw, ch, 0.1]} />
                      <meshStandardMaterial color={bank.glass ? '#334155' : '#1e293b'} metalness={0.78} roughness={0.3} />
                    </mesh>
                    {/* Left & Right Side Walls */}
                    {[-1, 1].map((side) => (
                      <mesh key={side} position={[side * (cw / 2 - 0.06), ch / 2, 0]}>
                        <boxGeometry args={[0.1, ch, cd]} />
                        <meshStandardMaterial color="#2c3a4f" metalness={0.72} roughness={0.32} />
                      </mesh>
                    ))}
                    {/* Stainless steel interior handrail */}
                    <mesh position={[0, 1.05, -cd / 2 + 0.2]}>
                      <boxGeometry args={[cw * 0.8, 0.06, 0.06]} />
                      <meshStandardMaterial color="#f1f5f9" metalness={0.95} roughness={0.16} />
                    </mesh>
                    {/* Illuminated cabin header floor indicator */}
                    <mesh position={[0, ch + 0.22, cd / 2 + 0.04]}>
                      <boxGeometry args={[cw * 0.72, 0.22, 0.06]} />
                      <meshStandardMaterial color={shaftColor} emissive={shaftColor} emissiveIntensity={1.1} />
                    </mesh>

                    {/* Freight Lift Cargo Detail */}
                    {bank.freight && (
                      <>
                        <mesh position={[0, 0.32, cd / 2 + 0.05]}>
                          <planeGeometry args={[cw * 0.92, 0.42]} />
                          <meshStandardMaterial map={hazardTex} />
                        </mesh>
                        <mesh position={[-1.0, 0.72, -0.7]}>
                          <boxGeometry args={[1.15, 1.15, 1.15]} />
                          <meshStandardMaterial color="#b45309" roughness={0.68} />
                        </mesh>
                        <mesh position={[0.95, 0.56, -0.7]}>
                          <boxGeometry args={[1.05, 0.85, 1.2]} />
                          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
                        </mesh>
                      </>
                    )}

                    {/* Wide Twin Sliding Doors (front +Z) — clear crisp metallic/glass leaves */}
                    <mesh
                      ref={(el) => {
                        doorLRefs.current[key] = el;
                      }}
                      position={[-cw * 0.24, ch / 2, cd / 2 + 0.02]}
                    >
                      <boxGeometry args={[cw * 0.47, ch - 0.16, 0.06]} />
                      <meshStandardMaterial
                        color={bank.glass ? '#38bdf8' : bank.freight ? '#475569' : '#3e4e65'}
                        transparent={bank.glass}
                        opacity={bank.glass ? 0.35 : 1}
                        metalness={0.85}
                        roughness={0.22}
                      />
                    </mesh>
                    <mesh
                      ref={(el) => {
                        doorRRefs.current[key] = el;
                      }}
                      position={[cw * 0.24, ch / 2, cd / 2 + 0.02]}
                    >
                      <boxGeometry args={[cw * 0.47, ch - 0.16, 0.06]} />
                      <meshStandardMaterial
                        color={bank.glass ? '#38bdf8' : bank.freight ? '#475569' : '#3e4e65'}
                        transparent={bank.glass}
                        opacity={bank.glass ? 0.35 : 1}
                        metalness={0.85}
                        roughness={0.22}
                      />
                    </mesh>
                  </group>
                </group>
              );
            })}
          </group>
        );
      })}

      {/* Quick Call Lift button beside central lift bank */}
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
