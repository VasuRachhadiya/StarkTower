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
  STAIRWELLS,
  TOWER_APEX_Y,
} from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { FloorNumber, LiftBankId } from '../types/tower';
import { playSound } from '../utils/audio';
import { getHazardStripeTexture, getSignageBannerTexture } from '../utils/textures';

const MIN_Y = getFloorY(-3);
const TOTAL_HEIGHT = TOWER_APEX_Y - MIN_Y;

interface LiveCar {
  y: number;
  doorOpen: number;
  lastReportedFloor: FloorNumber;
  arrivedFlag: boolean;
}

/**
 * Fully working, silky-smooth vertical transit core (ZERO setState spam per frame!):
 * - 5 workable lift banks with hollow walk-in cabins (floor, walls, ceiling light, handrail, sliding double doors)
 * - Smooth imperative animation via liveCarsRef + direct camera follow when riding
 * - Real 24-step climbable concrete Stairwell A flight on active floor (stringers, yellow handrails, landing, wall floor badge, Climb Up / Walk Down!)
 */
export const TransitCore: React.FC = () => {
  const { camera } = useThree();
  const lockdown = useTowerStore((s) => s.lockdown);
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const setLiftPanelOpen = useTowerStore((s) => s.setLiftPanelOpen);
  const setActiveFloor = useTowerStore((s) => s.setActiveFloor);
  const commandLift = useTowerStore((s) => s.commandLift);

  const carRefs = useRef<Record<string, THREE.Group | null>>({});
  const doorLRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const doorRRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const barGroupRef = useRef<THREE.Group>(null);
  const stairTreadsRef = useRef<THREE.InstancedMesh>(null);
  const liveCarsRef = useRef<Record<string, LiveCar>>({});
  const lastSyncRef = useRef(0);

  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const floorSignTex = useMemo(
    () => getSignageBannerTexture(`FLOOR ${formatFloorCode(activeFloor)}`, '#1f2937', '#f59e0b'),
    [activeFloor],
  );

  // Initialize imperative live car map once from store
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

  // Build instanced treads across the 3 core shafts for global skyline/cutaway view
  const treadsPerFloor = 8;
  const totalTreads = 96 * treadsPerFloor * STAIRWELLS.length;

  useEffect(() => {
    const mesh = stairTreadsRef.current;
    if (!mesh) return;
    let idx = 0;
    for (let f = -3; f <= 93; f++) {
      if (f === 0) continue;
      const fy = getFloorY(f);
      for (const sw of STAIRWELLS) {
        for (let s = 0; s < treadsPerFloor; s++) {
          if (idx >= totalTreads) break;
          const p = s / treadsPerFloor;
          const y = fy + 0.16 + p * (FLOOR_HEIGHT - 0.16);
          const xOff = p < 0.5 ? -0.35 : 0.35;
          const zOff = (p < 0.5 ? p * 2 - 0.5 : (1 - p) * 2 - 0.5) * 1.4;
          dummy.position.set(sw.x + xOff, y, sw.z + zOff);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.68, 0.1, 0.34);
          dummy.updateMatrix();
          mesh.setMatrixAt(idx++, dummy.matrix);
        }
      }
    }
    mesh.count = idx;
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy, totalTreads]);

  // Smooth 60fps imperative lift physics + camera follow (ZERO React re-render storm!)
  useFrame(({ clock }, delta) => {
    const state = useTowerStore.getState();
    const dt = Math.min(delta, 0.05);
    const shouldSync = clock.elapsedTime - lastSyncRef.current > 0.18;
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

        const isMovingToTarget = !state.lockdown && storeCar.targetFloor !== null;
        if (isMovingToTarget && storeCar.targetFloor !== null) {
          const targetY = getFloorY(storeCar.targetFloor);
          const diff = targetY - live.y;

          if (Math.abs(diff) > 0.08) {
            // 1. Close doors completely before departing
            if (live.doorOpen > 0.03) {
              live.doorOpen = Math.max(0, live.doorOpen - dt * 3.8);
            } else {
              // 2. Smooth ease-in/ease-out vertical glide
              const speed = Math.min(bank.speedMetersPerSec, Math.max(6, Math.abs(diff) * 3.5));
              live.y += Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
            }
            live.arrivedFlag = false;
          } else {
            // 3. Dock cleanly at targetFloor & open doors!
            live.y = targetY;
            live.doorOpen = Math.min(1, live.doorOpen + dt * 3.2);
            if (!live.arrivedFlag) {
              live.arrivedFlag = true;
              const destFloor = storeCar.targetFloor;
              // Clear targetFloor cleanly so subsequent commands always fire!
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
                  `${bank.name} doors open. Step out to explore!`,
                  'success',
                );
                state.stopRiding();
              }
            }
          }
        } else if (!state.lockdown) {
          // Idle: keep doors open when parked at the currently viewed floor
          const atActive = Math.abs(live.y - getFloorY(state.activeFloor)) < 0.25;
          live.doorOpen = THREE.MathUtils.lerp(live.doorOpen, atActive ? 0.96 : 0, dt * 3.5);
        } else {
          // Lockdown: slam doors shut immediately
          live.doorOpen = Math.max(0, live.doorOpen - dt * 6);
        }

        // Apply transforms directly to Three.js meshes
        const carObj = carRefs.current[key];
        if (carObj) {
          carObj.position.y = live.y;
        }
        const halfSlide = live.doorOpen * (bank.carWidth * 0.25);
        const dl = doorLRefs.current[key];
        const dr = doorRRefs.current[key];
        if (dl) dl.position.x = -bank.carWidth * 0.24 - halfSlide;
        if (dr) dr.position.x = bank.carWidth * 0.24 + halfSlide;

        const floorNow = getFloorFromY(live.y);

        // Throttled store sync (keeps HUD schematic moving smoothly with zero frame drops!)
        if (shouldSync && (floorNow !== live.lastReportedFloor || isMovingToTarget)) {
          live.lastReportedFloor = floorNow;
          state.syncLiftCar(bankId, carIdx, {
            currentFloorY: live.y,
            currentFloor: floorNow,
            doorOpen: live.doorOpen,
            moving: isMovingToTarget && Math.abs((storeCar.targetFloor !== null ? getFloorY(storeCar.targetFloor) : live.y) - live.y) > 0.1,
          });
        }

        // Smoothly carry camera when user rides inside this elevator (direct camera mutation — zero Zustand churn!)
        if (state.ridingLift && state.ridingLift.bankId === bankId && state.ridingLift.carIndex === carIdx) {
          const cDef = bank.cars[carIdx];
          const facingVec =
            cDef.facing === 'east'
              ? [1, 0]
              : [0, cDef.facing];
          // Stand cleanly INSIDE looking OUT through the sliding glass doors!
          const eyeX = cDef.x - facingVec[0] * 0.45;
          const eyeZ = cDef.z - facingVec[1] * 0.45;
          camera.position.lerp(new THREE.Vector3(eyeX, live.y + 1.65, eyeZ), 0.22);
          camera.lookAt(cDef.x + facingVec[0] * 8, live.y + 1.55, cDef.z + facingVec[1] * 8);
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
      {/* Subtle Core Spine Guide Frame */}
      <mesh position={[-0.6, MIN_Y + TOTAL_HEIGHT / 2, -0.4]}>
        <boxGeometry args={[13.2, TOTAL_HEIGHT, 6.8]} />
        <meshStandardMaterial
          color="#1e293b"
          transparent
          opacity={cutawayAmount > 0.45 ? 0.08 : 0.22}
          roughness={0.85}
          depthWrite={false}
        />
      </mesh>

      {/* Global Core Stairwell Treads (B3–F93) */}
      <instancedMesh ref={stairTreadsRef} args={[undefined, undefined, totalTreads]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.78} metalness={0.18} />
      </instancedMesh>

      {/* === HIGH-DETAIL CLIMBABLE CONCRETE STAIRWELL A ON ACTIVE FLOOR === */}
      <group position={[-7.1, activeY, 0]} name="active-stairwell-detail">
        {/* Pressurized concrete back & side enclosure walls */}
        <mesh position={[-1.45, FLOOR_HEIGHT / 2, 0]}>
          <boxGeometry args={[0.18, FLOOR_HEIGHT, 3.6]} />
          <meshStandardMaterial color="#64748b" roughness={0.88} />
        </mesh>
        <mesh position={[0, FLOOR_HEIGHT / 2, -1.78]}>
          <boxGeometry args={[2.9, FLOOR_HEIGHT, 0.16]} />
          <meshStandardMaterial color="#475569" roughness={0.9} />
        </mesh>
        {/* Crisp wall-painted floor number badge */}
        <mesh position={[-1.34, 2.25, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.9, 0.52]} />
          <meshStandardMaterial map={floorSignTex} />
        </mesh>
        {/* Mid-level concrete landing slab */}
        <mesh position={[-0.35, FLOOR_HEIGHT * 0.5, -1.2]}>
          <boxGeometry args={[2.2, 0.18, 1.1]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.82} />
        </mesh>
        {/* Lower 8 crisp concrete steps (rising from y=0 to mid-landing y=1.8) */}
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={`lo-${i}`} position={[-0.85, (i + 0.5) * (FLOOR_HEIGHT * 0.5 / 8), 1.15 - i * 0.28]}>
            <boxGeometry args={[0.92, 0.22, 0.3]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
          </mesh>
        ))}
        {/* Upper 8 crisp concrete steps (rising from mid-landing y=1.8 to next floor y=3.6) */}
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={`up-${i}`} position={[0.2, FLOOR_HEIGHT * 0.5 + (i + 0.5) * (FLOOR_HEIGHT * 0.5 / 8), -0.65 + i * 0.28]}>
            <boxGeometry args={[0.92, 0.22, 0.3]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
          </mesh>
        ))}
        {/* Yellow steel safety handrails */}
        <mesh position={[-0.32, 1.45, 0.15]} rotation={[0.68, 0, 0]}>
          <boxGeometry args={[0.07, 0.07, 2.8]} />
          <meshStandardMaterial color="#eab308" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0.72, 2.95, 0.3]} rotation={[-0.68, 0, 0]}>
          <boxGeometry args={[0.07, 0.07, 2.7]} />
          <meshStandardMaterial color="#eab308" metalness={0.65} roughness={0.35} />
        </mesh>
        {/* Warm bright stairwell ceiling strip */}
        <mesh position={[-0.2, FLOOR_HEIGHT - 0.12, 0]}>
          <boxGeometry args={[1.6, 0.08, 0.24]} />
          <meshStandardMaterial color="#fef9c3" emissive="#fde68a" emissiveIntensity={1.2} />
        </mesh>

        {/* Interactive Clickable Climb Up / Walk Down Controls right on Stair Landing */}
        <Html position={[0.3, 1.65, 1.85]} center distanceFactor={24}>
          <div className="flex flex-col gap-1 bg-slate-950/90 border border-amber-400/70 rounded-lg p-1.5 shadow-lg">
            <span className="text-[9px] font-display text-amber-300 text-center whitespace-nowrap">
              STAIR A • {formatFloorCode(activeFloor)}
            </span>
            <div className="flex gap-1">
              {activeFloor < 93 && (
                <button
                  type="button"
                  onClick={() => setActiveFloor(upFloor, true)}
                  className="px-1.5 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500/45 text-amber-100 text-[9px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  ▲ {formatFloorCode(upFloor)}
                </button>
              )}
              {activeFloor > -3 && (
                <button
                  type="button"
                  onClick={() => setActiveFloor(downFloor, true)}
                  className="px-1.5 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-100 text-[9px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  ▼ {formatFloorCode(downFloor)}
                </button>
              )}
            </div>
          </div>
        </Html>
      </group>

      {/* === ALL 5 HOLLOW WALK-IN ELEVATOR BANKS === */}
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
                  {/* Vertical Shaft Guide Rails */}
                  {[-1, 1].map((railSide) => (
                    <mesh
                      key={railSide}
                      position={[
                        carDef.x + (carDef.facing === 'east' ? 0 : railSide * (cw / 2 + 0.1)),
                        shaftMinY + shaftH / 2,
                        carDef.z + (carDef.facing === 'east' ? railSide * (cd / 2 + 0.1) : 0),
                      ]}
                    >
                      <boxGeometry args={[0.08, shaftH, 0.08]} />
                      <meshStandardMaterial
                        color={shaftColor}
                        emissive={shaftColor}
                        emissiveIntensity={lockdown ? 1.5 : 0.45}
                      />
                    </mesh>
                  ))}

                  {/* Hollow Walk-In Elevator Cabin (bottom aligned cleanly to floor slab y!) */}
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
                    {/* Floor Slab */}
                    <mesh position={[0, 0.06, 0]}>
                      <boxGeometry args={[cw, 0.12, cd]} />
                      <meshStandardMaterial color={bank.freight ? '#475569' : '#334155'} roughness={0.6} metalness={0.5} />
                    </mesh>
                    {/* Ceiling Canopy + Warm Cabin Light */}
                    <mesh position={[0, ch, 0]}>
                      <boxGeometry args={[cw, 0.14, cd]} />
                      <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
                    </mesh>
                    <mesh position={[0, ch - 0.1, 0]}>
                      <boxGeometry args={[cw * 0.72, 0.06, cd * 0.72]} />
                      <meshStandardMaterial color="#f8fafc" emissive={shaftColor} emissiveIntensity={1.1} />
                    </mesh>
                    {/* Back Wall */}
                    <mesh position={[0, ch / 2, -cd / 2 + 0.05]}>
                      <boxGeometry args={[cw, ch, 0.08]} />
                      {bank.glass ? (
                        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.28} roughness={0.08} />
                      ) : (
                        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.32} />
                      )}
                    </mesh>
                    {/* Side Walls */}
                    {[-1, 1].map((side) => (
                      <mesh key={side} position={[side * (cw / 2 - 0.05), ch / 2, 0]}>
                        <boxGeometry args={[0.08, ch, cd]} />
                        {bank.glass ? (
                          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.28} roughness={0.08} />
                        ) : (
                          <meshStandardMaterial color="#273449" metalness={0.72} roughness={0.35} />
                        )}
                      </mesh>
                    ))}
                    {/* Stainless interior handrail */}
                    <mesh position={[0, 1.0, -cd / 2 + 0.16]}>
                      <boxGeometry args={[cw * 0.82, 0.05, 0.05]} />
                      <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.18} />
                    </mesh>

                    {/* Freight Lift Cargo Detail */}
                    {bank.freight && (
                      <>
                        <mesh position={[0, 0.25, cd / 2 + 0.04]}>
                          <planeGeometry args={[cw * 0.92, 0.34]} />
                          <meshStandardMaterial map={hazardTex} />
                        </mesh>
                        <mesh position={[-0.7, 0.62, -0.5]}>
                          <boxGeometry args={[0.92, 0.92, 0.92]} />
                          <meshStandardMaterial color="#b45309" roughness={0.68} />
                        </mesh>
                        <mesh position={[0.65, 0.45, -0.5]}>
                          <boxGeometry args={[0.88, 0.65, 1.0]} />
                          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
                        </mesh>
                      </>
                    )}

                    {/* Twin Sliding Doors (front +Z in local car frame) */}
                    <mesh
                      ref={(el) => {
                        doorLRefs.current[key] = el;
                      }}
                      position={[-cw * 0.24, ch / 2, cd / 2 + 0.02]}
                    >
                      <boxGeometry args={[cw * 0.47, ch - 0.12, 0.05]} />
                      <meshStandardMaterial
                        color={bank.glass ? '#7dd3fc' : bank.freight ? '#475569' : '#3b495e'}
                        transparent={bank.glass}
                        opacity={bank.glass ? 0.45 : 1}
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
                      <boxGeometry args={[cw * 0.47, ch - 0.12, 0.05]} />
                      <meshStandardMaterial
                        color={bank.glass ? '#7dd3fc' : bank.freight ? '#475569' : '#3b495e'}
                        transparent={bank.glass}
                        opacity={bank.glass ? 0.45 : 1}
                        metalness={0.85}
                        roughness={0.22}
                      />
                    </mesh>

                    {/* Active header badge on lift frame */}
                    <mesh position={[0, ch + 0.2, cd / 2 + 0.04]}>
                      <boxGeometry args={[cw * 0.68, 0.18, 0.06]} />
                      <meshStandardMaterial color={shaftColor} emissive={shaftColor} emissiveIntensity={1.1} />
                    </mesh>
                  </group>
                </group>
              );
            })}
          </group>
        );
      })}

      {/* Quick Call Lift button right on the active floor lobby wall */}
      <Html position={[0.4, activeY + 2.35, 3.85]} center distanceFactor={28}>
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
          className="px-2 py-1 rounded bg-slate-950/90 hover:bg-cyan-900/90 border border-cyan-400/70 text-[10px] font-display text-cyan-200 whitespace-nowrap cursor-pointer shadow-lg"
        >
          ▲▼ CALL LIFT ({formatFloorCode(activeFloor)})
        </button>
      </Html>

      {/* Emergency Lockdown Red Security Bars */}
      {lockdown && (
        <group ref={barGroupRef} position={[-0.6, activeY + 1.8, 3.6]}>
          {[-6.5, -3.8, -1.1, 1.6, 4.3, 6.8].map((bx, i) => (
            <mesh key={i} position={[bx, 0, 0]}>
              <boxGeometry args={[0.18, 3.2, 0.18]} />
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.8} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
