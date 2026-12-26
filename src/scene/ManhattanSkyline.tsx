import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TimeOfDay } from '../types/tower';
import { useTowerStore } from '../store/useTowerStore';
import { getCityTowerWindowTexture } from '../utils/textures';

interface ManhattanProps {
  timeOfDay: TimeOfDay;
}

const CITY_TOWER_COUNT = 210;
const TRAFFIC_COUNT = 90;

/**
 * 360° Midtown Manhattan Environment:
 * - Grand Central Terminal + Park Ave elevated viaduct directly at foot of Stark Tower
 * - Chrysler Building (glowing Art Deco crown) to East-Northeast
 * - Empire State Building to South-Southwest
 * - East River & suspension bridges, Central Park greenery to North
 * - 210 Instanced surrounding skyscrapers + animated yellow cabs/traffic + drifting clouds + beacons
 */
export const ManhattanSkyline: React.FC<ManhattanProps> = ({ timeOfDay }) => {
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const towersRef = useRef<THREE.InstancedMesh>(null);
  const trafficRef = useRef<THREE.InstancedMesh>(null);
  const treesRef = useRef<THREE.InstancedMesh>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const heliRef = useRef<THREE.Group>(null);

  const cityTex = useMemo(() => getCityTowerWindowTexture(), []);
  const night = timeOfDay === 'night';
  const sunset = timeOfDay === 'sunset';

  // Deterministic Midtown skyline layout leaving Stark Tower + Grand Central + avenues clear
  const towerData = useMemo(() => {
    const arr: Array<{ x: number; z: number; w: number; d: number; h: number; shade: string }> = [];
    const shades = night
      ? ['#1c283a', '#162235', '#243045', '#1d2432', '#0f1c2e']
      : sunset
        ? ['#4a5568', '#5c5560', '#3d4c63', '#6b5e59', '#38465e']
        : ['#64748b', '#748498', '#55657a', '#8592a2', '#475569'];
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < CITY_TOWER_COUNT * 2 && arr.length < CITY_TOWER_COUNT; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 78 + Math.pow(rand(), 0.78) * 390;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      // Leave Park Ave corridor, Grand Central (+Z), Central Park (-Z far), East River (+X far) clear
      if (Math.abs(x) < 36 && z > -20 && z < 115) continue;
      if (x > 400) continue; // East River
      if (z < -265 && Math.abs(x) < 220) continue; // Central Park
      // Leave space for Chrysler & Empire State landmarks
      if (Math.hypot(x - 210, z - -38) < 48) continue;
      if (Math.hypot(x - -185, z - 240) < 58) continue;
      const w = 16 + rand() * 24;
      const d = 16 + rand() * 24;
      const distFactor = Math.max(0.28, 1 - dist / 520);
      const h = (38 + Math.pow(rand(), 1.45) * 195) * (0.65 + distFactor * 0.55);
      arr.push({ x, z, w, d, h, shade: shades[i % shades.length] });
    }
    return arr;
  }, [night, sunset]);

  // Traffic lane descriptors (Park Ave + 42nd St + cross streets)
  const trafficData = useMemo(() => {
    const items: Array<{ laneAxis: 'x' | 'z'; offset: number; pos: number; speed: number; dir: 1 | -1; color: string }> = [];
    for (let i = 0; i < TRAFFIC_COUNT; i++) {
      const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
      const dir: 1 | -1 = i % 4 < 2 ? 1 : -1;
      const laneOffset = axis === 'x'
        ? (dir > 0 ? 52 : 60) + (i % 3) * 2.5
        : (dir > 0 ? -42 : -50) + (i % 3) * 2.5;
      const speed = 14 + (i % 7) * 2.5;
      const color = i % 3 === 0 ? '#facc15' : i % 3 === 1 ? '#e2e8f0' : '#ef4444';
      items.push({ laneAxis: axis, offset: laneOffset, pos: -260 + (i / TRAFFIC_COUNT) * 520, speed, dir, color });
    }
    return items;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const mesh = towersRef.current;
    if (!mesh) return;
    towerData.forEach((t, i) => {
      dummy.position.set(t.x, t.h / 2 - 0.1, t.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(t.w, t.h, t.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      colorObj.set(t.shade);
      mesh.setColorAt(i, colorObj);
    });
    mesh.count = towerData.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [towerData, dummy, colorObj]);

  // Central Park instanced canopy trees
  useEffect(() => {
    const mesh = treesRef.current;
    if (!mesh) return;
    let idx = 0;
    for (let r = 0; r < 14; r++) {
      for (let c = 0; c < 18; c++) {
        if (idx >= 252) break;
        const jitterX = Math.sin(r * 19 + c * 7) * 8;
        const jitterZ = Math.cos(r * 13 + c * 11) * 7;
        const x = -195 + c * 22 + jitterX;
        const z = -280 - r * 14 + jitterZ;
        const s = 4.5 + ((r * 5 + c) % 5) * 1.1;
        dummy.position.set(x, s * 0.85, z);
        dummy.scale.set(s, s * 1.05, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    mesh.count = idx;
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const cars = trafficRef.current;
    if (cars) {
      trafficData.forEach((c, i) => {
        c.pos += c.speed * c.dir * delta;
        if (c.pos > 280) c.pos = -280;
        if (c.pos < -280) c.pos = 280;
        if (c.laneAxis === 'x') {
          dummy.position.set(c.pos, 0.75, c.offset);
          dummy.rotation.set(0, Math.PI / 2, 0);
        } else {
          dummy.position.set(c.offset, 0.75, c.pos);
          dummy.rotation.set(0, 0, 0);
        }
        dummy.scale.set(2.0, 1.35, 4.3);
        dummy.updateMatrix();
        cars.setMatrixAt(i, dummy.matrix);
        colorObj.set(c.color);
        cars.setColorAt(i, colorObj);
      });
      cars.instanceMatrix.needsUpdate = true;
      if (cars.instanceColor) cars.instanceColor.needsUpdate = true;
    }

    if (cloudsRef.current) {
      cloudsRef.current.rotation.y = t * 0.004;
    }
    if (heliRef.current) {
      const ang = t * 0.14;
      heliRef.current.position.set(Math.cos(ang) * 145, 255 + Math.sin(t * 0.7) * 6, Math.sin(ang) * 145);
    }
  });

  const groundColor = night ? '#0a1019' : sunset ? '#232630' : '#3a424d';

  return (
    <group name="midtown-manhattan">
      {/* Main Manhattan island ground plane (with central subterranean cutout rim for B3–B1 visibility) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, 0]} receiveShadow>
        <ringGeometry args={[32, 720, 48]} />
        <meshStandardMaterial color={groundColor} roughness={0.92} metalness={0.08} />
      </mesh>
      {/* Street plaza skirt hugging tower lobby entrance (fades cleanly when inspecting basements B3–B1!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[128, 128, 0.18]} />
        <meshStandardMaterial
          color={night ? '#121826' : '#334155'}
          roughness={0.85}
          transparent={activeFloor < 1 || cutawayAmount > 0.65}
          opacity={activeFloor < 1 ? 0.16 : cutawayAmount > 0.65 ? 0.45 : 1}
          depthWrite={activeFloor >= 1 && cutawayAmount <= 0.65}
        />
      </mesh>

      {/* Grand Central Terminal (directly at base of Stark Tower on +Z / 42nd St) */}
      <group position={[0, 0, 42]} name="grand-central">
        <mesh position={[0, 9.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[64, 19, 24]} />
          <meshStandardMaterial color={night ? '#4e483f' : '#b7ad9a'} roughness={0.78} metalness={0.08} />
        </mesh>
        {/* Iconic copper-green mansard roof */}
        <mesh position={[0, 20.5, 0]}>
          <boxGeometry args={[66, 3.2, 26]} />
          <meshStandardMaterial color="#3c6e63" roughness={0.62} metalness={0.28} />
        </mesh>
        {/* Glowing arched facade windows */}
        {[-20, -10, 0, 10, 20].map((wx) => (
          <mesh key={wx} position={[wx, 10.5, 12.15]}>
            <boxGeometry args={[5.5, 11, 0.35]} />
            <meshStandardMaterial
              color="#fef3c7"
              emissive="#fbbf24"
              emissiveIntensity={night ? 1.8 : 0.4}
            />
          </mesh>
        ))}
        {/* Park Avenue Elevated Viaduct arms wrapping around Grand Central */}
        <mesh position={[-36, 4.2, -16]}>
          <boxGeometry args={[9, 0.9, 68]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
        <mesh position={[36, 4.2, -16]}>
          <boxGeometry args={[9, 0.9, 68]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
        {/* Streetlamps along Park Ave front plaza */}
        {[-22, -11, 11, 22].map((lx) => (
          <group key={lx} position={[lx, 0, 20]}>
            <mesh position={[0, 3.2, 0]}>
              <cylinderGeometry args={[0.14, 0.18, 6.4, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} />
            </mesh>
            <mesh position={[0, 6.5, 0]}>
              <sphereGeometry args={[0.42, 10, 10]} />
              <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={night ? 3.2 : 0.6} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Road strips */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 56]}>
        <planeGeometry args={[620, 20]} />
        <meshStandardMaterial color="#1e242e" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-46, 0.02, 0]}>
        <planeGeometry args={[20, 620]} />
        <meshStandardMaterial color="#1e242e" roughness={0.95} />
      </mesh>

      {/* Animated Street Traffic (yellow cabs + sedans!) */}
      <instancedMesh ref={trafficRef} args={[undefined, undefined, TRAFFIC_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial emissive="#fef08a" emissiveIntensity={night ? 0.5 : 0.12} roughness={0.4} metalness={0.35} />
      </instancedMesh>

      {/* Chrysler Building (East-Northeast iconic Art Deco crown!) */}
      <group position={[210, 0, -38]} name="chrysler-building">
        <mesh position={[0, 48, 0]} castShadow>
          <boxGeometry args={[42, 96, 42]} />
          <meshStandardMaterial map={cityTex} color="#9c968b" roughness={0.62} metalness={0.2} />
        </mesh>
        <mesh position={[0, 165, 0]} castShadow>
          <boxGeometry args={[28, 145, 28]} />
          <meshStandardMaterial map={cityTex} color="#b5afa4" roughness={0.55} metalness={0.28} />
        </mesh>
        {[0, 1, 2, 3, 4].map((tier) => (
          <mesh key={tier} position={[0, 240 + tier * 8.5, 0]}>
            <cylinderGeometry args={[13 - tier * 2.1, 15 - tier * 2.2, 8.2, 16]} />
            <meshStandardMaterial
              color="#e2e8f0"
              emissive="#fef3c7"
              emissiveIntensity={night ? 1.35 : 0.35}
              metalness={0.85}
              roughness={0.18}
            />
          </mesh>
        ))}
        <mesh position={[0, 304, 0]}>
          <coneGeometry args={[3.5, 48, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.14} />
        </mesh>
      </group>

      {/* Empire State Building (South-Southwest!) */}
      <group position={[-185, 0, 240]} name="empire-state-building">
        <mesh position={[0, 28, 0]}>
          <boxGeometry args={[62, 56, 46]} />
          <meshStandardMaterial map={cityTex} color="#8f897e" roughness={0.72} />
        </mesh>
        <mesh position={[0, 178, 0]}>
          <boxGeometry args={[36, 255, 28]} />
          <meshStandardMaterial map={cityTex} color="#a6a094" roughness={0.65} />
        </mesh>
        <mesh position={[0, 326, 0]}>
          <boxGeometry args={[22, 42, 18]} />
          <meshStandardMaterial color="#cbd5e1" emissive="#38bdf8" emissiveIntensity={night ? 0.9 : 0.2} roughness={0.4} />
        </mesh>
        <mesh position={[0, 378, 0]}>
          <cylinderGeometry args={[2.2, 4.5, 64, 14]} />
          <meshStandardMaterial color="#f8fafc" emissive="#fef3c7" emissiveIntensity={night ? 1.6 : 0.4} metalness={0.8} />
        </mesh>
      </group>

      {/* 210 Instanced Surrounding Midtown Skyscrapers */}
      <instancedMesh ref={towersRef} args={[undefined, undefined, towerData.length]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={cityTex}
          emissive={night ? '#fbbf24' : '#38bdf8'}
          emissiveMap={cityTex}
          emissiveIntensity={night ? 0.72 : sunset ? 0.24 : 0.08}
          roughness={0.48}
          metalness={0.42}
        />
      </instancedMesh>

      {/* East River + Suspension Bridge Silhouettes (+X edge) */}
      <group position={[540, -0.02, 0]} name="east-river">
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[260, 1100]} />
          <meshPhysicalMaterial
            color={night ? '#041226' : '#0f3f66'}
            roughness={0.14}
            metalness={0.85}
            reflectivity={0.95}
          />
        </mesh>
        {/* Bridge deck */}
        <mesh position={[0, 26, -70]}>
          <boxGeometry args={[250, 3.2, 14]} />
          <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.45} />
        </mesh>
        {[-65, 65].map((bx) => (
          <mesh key={bx} position={[bx, 48, -70]}>
            <boxGeometry args={[5.5, 64, 16]} />
            <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.45} />
          </mesh>
        ))}
      </group>

      {/* Central Park Greenery (North / -Z) */}
      <group name="central-park">
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -370]}>
          <planeGeometry args={[430, 230]} />
          <meshStandardMaterial color={night ? '#0c2618' : '#1f5130'} roughness={0.96} />
        </mesh>
        <instancedMesh ref={treesRef} args={[undefined, undefined, 252]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={night ? '#123823' : '#2d6a3e'} roughness={0.9} />
        </instancedMesh>
      </group>

      {/* Atmospheric drifting clouds around upper tower */}
      <group ref={cloudsRef}>
        {[
          [160, 290, -140, 62],
          [-210, 315, -160, 74],
          [185, 330, 175, 58],
          [-160, 270, 210, 68],
          [0, 345, -240, 82],
        ].map(([cx, cy, cz, cs], i) => (
          <mesh key={i} position={[cx, cy, cz]} scale={[cs, cs * 0.24, cs * 0.65]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial
              color={night ? '#1e293b' : sunset ? '#fed7aa' : '#e2e8f0'}
              transparent
              opacity={night ? 0.14 : sunset ? 0.22 : 0.25}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Distant circling helicopter / aircraft beacon */}
      <group ref={heliRef}>
        <mesh>
          <sphereGeometry args={[1.1, 8, 8]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={3.5} toneMapped={false} />
        </mesh>
        <mesh position={[3, 0, 0]}>
          <sphereGeometry args={[0.85, 8, 8]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={3.0} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};
