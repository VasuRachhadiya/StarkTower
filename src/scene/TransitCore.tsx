import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  FLOOR_HEIGHT,
  getFloorFromY,
  getFloorY,
  LIFT_BANK_ORDER,
  LIFT_BANKS,
  STAIRWELLS,
  TOWER_APEX_Y,
} from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { LiftBankId } from '../types/tower';
import { playSound } from '../utils/audio';
import { getHazardStripeTexture } from '../utils/textures';

const MIN_Y = getFloorY(-3); // -10.8
const TOTAL_HEIGHT = TOWER_APEX_Y - MIN_Y;

/**
 * Physically modeled central vertical transit core spanning B3–F93:
 * - All 5 animated lift banks moving smoothly inside visible shafts with opening/closing double doors
 * - Oversized Freight & Luggage Lift with hazard stripes & cargo crates
 * - Transparent Glass Tactical Security Lift gliding visibly along the east atrium face
 * - J.A.R.V.I.S. Emergency Lockdown red security bars & pulsing beacons
 * - 3 fire-rated concrete core stairwells with ~1,800 instanced stair treads
 */
export const TransitCore: React.FC = () => {
  const lockdown = useTowerStore((s) => s.lockdown);
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const setLiftPanelOpen = useTowerStore((s) => s.setLiftPanelOpen);
  const liftsSnapshot = useTowerStore((s) => s.lifts);

  // Refs for smooth 60fps imperative motion (no React re-render per frame!)
  const carRefs = useRef<Record<string, THREE.Group | null>>({});
  const doorLRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const doorRRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const barGroupRef = useRef<THREE.Group>(null);
  const stairTreadsRef = useRef<THREE.InstancedMesh>(null);
  const lastSyncRef = useRef(0);

  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Build instanced stair treads across all 3 core stairwells (B3–F93)
  const treadsPerFloor = 6; // clean visual flight per floor across 3 shafts (1,728 total stair steps!)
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
          const y = fy + 0.3 + p * (FLOOR_HEIGHT - 0.3);
          const xOff = (p < 0.5 ? -0.35 : 0.35);
          const zOff = (p < 0.5 ? p * 2 - 0.5 : (1 - p) * 2 - 0.5) * 1.4;
          dummy.position.set(sw.x + xOff, y, sw.z + zOff);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.68, 0.14, 0.38);
          dummy.updateMatrix();
          mesh.setMatrixAt(idx++, dummy.matrix);
        }
      }
    }
    mesh.count = idx;
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy, totalTreads]);

  // Smoothly animate every lift car, its sliding doors, and camera tracking when user is riding
  useFrame(({ clock }, delta) => {
    const state = useTowerStore.getState();
    const dt = Math.min(delta, 0.08);
    const shouldSync = clock.elapsedTime - lastSyncRef.current > 0.12;
    if (shouldSync) lastSyncRef.current = clock.elapsedTime;

    for (const bankId of LIFT_BANK_ORDER) {
      const bank = LIFT_BANKS[bankId];
      const cars = state.lifts[bankId];

      cars.forEach((car, carIdx) => {
        const key = `${bankId}-${carIdx}`;
        const group = carRefs.current[key];
        const doorL = doorLRefs.current[key];
        const doorR = doorRRefs.current[key];

        let curY = car.currentFloorY;
        let doorOpen = car.doorOpen;
        let moving = car.moving;
        let arrived = false;

        if (!state.lockdown && car.targetFloor !== null) {
          const targetY = getFloorY(car.targetFloor);
          const diff = targetY - curY;
          if (Math.abs(diff) < 0.15) {
            curY = targetY;
            moving = false;
            doorOpen = Math.min(1, doorOpen + dt * 3.5);
            if (car.moving) arrived = true;
          } else {
            // Close doors first, then zip smoothly along shaft
            if (doorOpen > 0.05) {
              doorOpen = Math.max(0, doorOpen - dt * 5.0);
            } else {
              const step = Math.sign(diff) * Math.min(Math.abs(diff), bank.speedMetersPerSec * dt);
              curY += step;
              moving = true;
            }
          }
        } else if (!state.lockdown && car.targetFloor === null) {
          const nearActive = Math.abs(car.currentFloor - state.activeFloor) === 0;
          doorOpen = THREE.MathUtils.lerp(doorOpen, nearActive ? 0.92 : 0.0, dt * 4.0);
        }

        if (group) {
          group.position.y = curY + bank.carHeight / 2 + 0.08;
        }
        const halfDoorSlide = doorOpen * (bank.carWidth * 0.24);
        if (doorL) doorL.position.x = -bank.carWidth * 0.23 - halfDoorSlide;
        if (doorR) doorR.position.x = bank.carWidth * 0.23 + halfDoorSlide;

        const nearestFloor = getFloorFromY(curY);

        // Update store directly on arrival or throttled interval
        if (arrived || (shouldSync && (Math.abs(curY - car.currentFloorY) > 0.01 || Math.abs(doorOpen - car.doorOpen) > 0.02))) {
          state.syncLiftCar(bankId, carIdx, {
            currentFloorY: curY,
            currentFloor: nearestFloor,
            moving,
            doorOpen,
            direction: moving ? (car.targetFloor !== null && getFloorY(car.targetFloor) > curY ? 1 : -1) : 0,
          });
        }

        // Follow camera smoothly if user is riding this lift!
        if (state.ridingLift && state.ridingLift.bankId === bankId && state.ridingLift.carIndex === carIdx) {
          const cDef = bank.cars[carIdx];
          const camOffsetZ = cDef.facing === 'east' ? 0 : cDef.facing * 4.8;
          const camOffsetX = cDef.facing === 'east' ? 5.6 : 0;
          state.requestCamera(
            [cDef.x + camOffsetX, curY + 2.3, cDef.z + camOffsetZ],
            [cDef.x, curY + 1.4, cDef.z],
            true,
            `Riding ${bank.shortLabel}`,
          );
          if (state.activeFloor !== nearestFloor) {
            useTowerStore.setState({ activeFloor: nearestFloor });
          }
          if (arrived) {
            if (state.audioEnabled) playSound('ding');
            state.pushAlert(
              `ARRIVED • ${nearestFloor < 0 ? `B${Math.abs(nearestFloor)}` : `F${String(nearestFloor).padStart(2, '0')}`}`,
              `${bank.name} doors opening. Welcome to your destination.`,
              'success',
            );
            state.stopRiding();
          }
        }
      });
    }

    // Pulse red security lockdown bars
    if (barGroupRef.current) {
      barGroupRef.current.children.forEach((child, idx) => {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (m && m.emissiveIntensity !== undefined) {
          m.emissiveIntensity = 1.6 + Math.sin(clock.elapsedTime * 6 + idx) * 1.1;
        }
      });
    }
  });

  const activeY = getFloorY(activeFloor);

  return (
    <group name="central-transit-core">
      {/* Pressurized Concrete Core Spine (subtle transparency when zoomed in cutaway) */}
      <mesh position={[-0.6, MIN_Y + TOTAL_HEIGHT / 2, -0.4]}>
        <boxGeometry args={[12.8, TOTAL_HEIGHT, 6.4]} />
        <meshStandardMaterial
          color="#151e2c"
          transparent
          opacity={cutawayAmount > 0.5 ? 0.14 : 0.34}
          roughness={0.85}
          metalness={0.25}
          depthWrite={false}
        />
      </mesh>

      {/* 3 Fire-Rated Concrete Core Stairwell Shafts + 1,728 Instanced Stair Treads */}
      {STAIRWELLS.map((sw) => (
        <mesh key={sw.id} position={[sw.x, MIN_Y + TOTAL_HEIGHT / 2, sw.z]}>
          <boxGeometry args={[1.65, TOTAL_HEIGHT, 2.6]} />
          <meshStandardMaterial
            color="#334155"
            transparent
            opacity={0.18}
            roughness={0.9}
            depthWrite={false}
          />
        </mesh>
      ))}
      <instancedMesh ref={stairTreadsRef} args={[undefined, undefined, totalTreads]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.78} metalness={0.2} />
      </instancedMesh>

      {/* All 5 Workable Lift Shafts & Animated Moving Cars */}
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
              const carState = liftsSnapshot[bankId]?.[idx];
              const rotY = carDef.facing === 'east' ? Math.PI / 2 : carDef.facing === -1 ? Math.PI : 0;

              return (
                <group key={key}>
                  {/* Vertical Shaft Guide Rails */}
                  <mesh position={[carDef.x, shaftMinY + shaftH / 2, carDef.z]}>
                    <boxGeometry args={[bank.carWidth + 0.25, shaftH, bank.carDepth + 0.25]} />
                    <meshStandardMaterial
                      color={shaftColor}
                      transparent
                      opacity={bank.glass ? 0.14 : 0.08}
                      wireframe={cutawayAmount > 0.5 && !bank.glass}
                      depthWrite={false}
                    />
                  </mesh>
                  {/* Vertical illuminated rail beacon strips */}
                  {[-1, 1].map((railSide) => (
                    <mesh
                      key={railSide}
                      position={[
                        carDef.x + (carDef.facing === 'east' ? 0 : railSide * (bank.carWidth / 2 + 0.12)),
                        shaftMinY + shaftH / 2,
                        carDef.z + (carDef.facing === 'east' ? railSide * (bank.carDepth / 2 + 0.12) : 0),
                      ]}
                    >
                      <boxGeometry args={[0.07, shaftH, 0.07]} />
                      <meshStandardMaterial
                        color={shaftColor}
                        emissive={shaftColor}
                        emissiveIntensity={lockdown ? 1.8 : 0.55}
                        transparent
                        opacity={0.75}
                      />
                    </mesh>
                  ))}

                  {/* Animated Lift Car */}
                  <group
                    ref={(el) => {
                      carRefs.current[key] = el;
                    }}
                    position={[carDef.x, (carState?.currentFloorY ?? getFloorY(bank.minFloor)) + bank.carHeight / 2, carDef.z]}
                    rotation={[0, rotY, 0]}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLiftPanelOpen(true);
                    }}
                  >
                    {/* Car Shell */}
                    <mesh>
                      <boxGeometry args={[bank.carWidth, bank.carHeight, bank.carDepth]} />
                      {bank.glass ? (
                        <meshPhysicalMaterial
                          color="#bae6fd"
                          transparent
                          opacity={0.34}
                          roughness={0.08}
                          metalness={0.5}
                          emissive={shaftColor}
                          emissiveIntensity={0.22}
                        />
                      ) : (
                        <meshStandardMaterial
                          color={bank.freight ? '#2c3440' : '#182436'}
                          metalness={0.82}
                          roughness={0.3}
                          emissive={shaftColor}
                          emissiveIntensity={0.12}
                        />
                      )}
                    </mesh>

                    {/* Ceiling light ring inside cab */}
                    <mesh position={[0, bank.carHeight / 2 + 0.05, 0]}>
                      <boxGeometry args={[bank.carWidth * 0.96, 0.12, bank.carDepth * 0.96]} />
                      <meshStandardMaterial
                        color={shaftColor}
                        emissive={shaftColor}
                        emissiveIntensity={lockdown ? 2.4 : 1.5}
                        toneMapped={false}
                      />
                    </mesh>

                    {/* Freight Lift Cargo Detail: Caution Stripes & Armor/Luggage Crates */}
                    {bank.freight && (
                      <>
                        <mesh position={[0, -bank.carHeight / 2 + 0.25, bank.carDepth / 2 + 0.03]}>
                          <planeGeometry args={[bank.carWidth * 0.95, 0.36]} />
                          <meshStandardMaterial map={hazardTex} />
                        </mesh>
                        <mesh position={[-0.7, -bank.carHeight / 2 + 0.65, -0.4]}>
                          <boxGeometry args={[0.95, 0.95, 0.95]} />
                          <meshStandardMaterial color="#b45309" roughness={0.65} />
                        </mesh>
                        <mesh position={[0.65, -bank.carHeight / 2 + 0.48, -0.5]}>
                          <boxGeometry args={[0.85, 0.65, 1.05]} />
                          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
                        </mesh>
                      </>
                    )}

                    {/* Sliding double lift doors (front +Z in car local space) */}
                    <mesh
                      ref={(el) => {
                        doorLRefs.current[key] = el;
                      }}
                      position={[-bank.carWidth * 0.23, 0, bank.carDepth / 2 + 0.04]}
                    >
                      <boxGeometry args={[bank.carWidth * 0.45, bank.carHeight - 0.18, 0.06]} />
                      <meshStandardMaterial
                        color={bank.glass ? '#7dd3fc' : bank.freight ? '#475569' : '#334155'}
                        transparent={bank.glass}
                        opacity={bank.glass ? 0.45 : 1}
                        metalness={0.85}
                        roughness={0.25}
                      />
                    </mesh>
                    <mesh
                      ref={(el) => {
                        doorRRefs.current[key] = el;
                      }}
                      position={[bank.carWidth * 0.23, 0, bank.carDepth / 2 + 0.04]}
                    >
                      <boxGeometry args={[bank.carWidth * 0.45, bank.carHeight - 0.18, 0.06]} />
                      <meshStandardMaterial
                        color={bank.glass ? '#7dd3fc' : bank.freight ? '#475569' : '#334155'}
                        transparent={bank.glass}
                        opacity={bank.glass ? 0.45 : 1}
                        metalness={0.85}
                        roughness={0.25}
                      />
                    </mesh>
                  </group>
                </group>
              );
            })}
          </group>
        );
      })}

      {/* Emergency Lockdown Red Security Bars & Strobes across active floor transit core */}
      {lockdown && (
        <group ref={barGroupRef} position={[-0.6, activeY + 1.8, 3.6]}>
          {[-6.5, -3.8, -1.1, 1.6, 4.3, 6.8].map((bx, i) => (
            <mesh key={i} position={[bx, 0, 0]}>
              <boxGeometry args={[0.18, 3.2, 0.18]} />
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.5} toneMapped={false} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
