import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTowerStore } from '../store/useTowerStore';
import type { TimeOfDay } from '../types/tower';
import {
  getCityTowerWindowTexture,
  getGrandCentralStoneTexture,
  getRoadAsphaltTexture,
  getSidewalkTexture,
} from '../utils/textures';

interface ManhattanProps {
  timeOfDay: TimeOfDay;
}

const CITY_TOWER_COUNT = 220;
const TRAFFIC_COUNT = 96;

/**
 * Razor-sharp, zero-Z-fighting 360° Midtown Manhattan Environment:
 * Strict vertical layering eliminates ALL ground flicker/blur:
 *   - Outer bedrock / island ground:   y = -0.45
 *   - Asphalt road avenues:            y = -0.18
 *   - Raised concrete sidewalks/plaza: y =  0.00 (height 0.16 -> top +0.08)
 *   - Tower F01 lobby marble slab:     y = +0.12 (no overlap!)
 * Includes detailed Grand Central Terminal at z = +48 (completely clear of podium z = -19..+19),
 * twin Park Ave viaduct ramps, Chrysler Building, Empire State Building, East River & Central Park.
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
  const roadTex = useMemo(() => getRoadAsphaltTexture(), []);
  const sidewalkTex = useMemo(() => getSidewalkTexture(), []);
  const gctStoneTex = useMemo(() => getGrandCentralStoneTexture(), []);

  const night = timeOfDay === 'night';
  const sunset = timeOfDay === 'sunset';

  const towerData = useMemo(() => {
    const arr: Array<{ x: number; z: number; w: number; d: number; h: number; shade: string }> = [];
    const shades = night
      ? ['#243044', '#1d2738', '#2a364c', '#202b3e', '#1a2334']
      : sunset
        ? ['#646b78', '#75686e', '#526175', '#82716a', '#48576e']
        : ['#7c8999', '#8e99a8', '#6a788a', '#9ea7b2', '#5b687a'];
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < CITY_TOWER_COUNT * 2 && arr.length < CITY_TOWER_COUNT; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 94 + Math.pow(rand(), 0.78) * 410;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      // Keep Park Ave corridor, Grand Central Terminal (+Z), Central Park (-Z far), East River (+X) completely clear!
      if (Math.abs(x) < 48 && z > -28 && z < 126) continue;
      if (x > 400) continue;
      if (z < -265 && Math.abs(x) < 220) continue;
      if (Math.hypot(x - 210, z - -38) < 52) continue; // Chrysler
      if (Math.hypot(x - -195, z - 245) < 62) continue; // Empire State
      const w = 18 + rand() * 24;
      const d = 18 + rand() * 24;
      const distFactor = Math.max(0.3, 1 - dist / 540);
      const h = (42 + Math.pow(rand(), 1.4) * 190) * (0.65 + distFactor * 0.52);
      arr.push({ x, z, w, d, h, shade: shades[i % shades.length] });
    }
    return arr;
  }, [night, sunset]);

  const trafficData = useMemo(() => {
    const items: Array<{ laneAxis: 'x' | 'z'; offset: number; pos: number; speed: number; dir: 1 | -1; color: string }> = [];
    for (let i = 0; i < TRAFFIC_COUNT; i++) {
      const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
      const dir: 1 | -1 = i % 4 < 2 ? 1 : -1;
      const laneOffset = axis === 'x'
        ? (dir > 0 ? 69 : 77) + (i % 2) * 3.0 // 42nd Street cleanly south of Grand Central!
        : (dir > 0 ? -49 : -57) + (i % 2) * 3.0; // Vanderbilt / Madison Ave cleanly west of plaza!
      const speed = 15 + (i % 7) * 2.4;
      const color = i % 3 === 0 ? '#facc15' : i % 3 === 1 ? '#f1f5f9' : '#ef4444';
      items.push({ laneAxis: axis, offset: laneOffset, pos: -280 + (i / TRAFFIC_COUNT) * 560, speed, dir, color });
    }
    return items;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const mesh = towersRef.current;
    if (!mesh) return;
    towerData.forEach((t, i) => {
      dummy.position.set(t.x, t.h / 2 - 0.45, t.z);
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

  useEffect(() => {
    const mesh = treesRef.current;
    if (!mesh) return;
    let idx = 0;
    for (let r = 0; r < 14; r++) {
      for (let c = 0; c < 18; c++) {
        if (idx >= 252) break;
        const x = -195 + c * 22 + Math.sin(r * 19 + c * 7) * 8;
        const z = -280 - r * 14 + Math.cos(r * 13 + c * 11) * 7;
        const s = 4.6 + ((r * 5 + c) % 5) * 1.1;
        dummy.position.set(x, s * 0.8 - 0.4, z);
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
          dummy.position.set(c.pos, 0.55, c.offset);
          dummy.rotation.set(0, Math.PI / 2, 0);
        } else {
          dummy.position.set(c.offset, 0.55, c.pos);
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

    if (cloudsRef.current) cloudsRef.current.rotation.y = t * 0.003;
    if (heliRef.current) {
      const ang = t * 0.14;
      heliRef.current.position.set(Math.cos(ang) * 155, 255 + Math.sin(t * 0.7) * 5, Math.sin(ang) * 155);
    }
  });

  const groundColor = night ? '#111824' : sunset ? '#2d333d' : '#4a5360';
  const showBasementPit = activeFloor < 1 || cutawayAmount > 0.72;

  return (
    <group name="midtown-manhattan">
      {/* === LAYER 1: BASE BEDROCK GROUND (y = -0.45, clean outer ring around tower core) === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]} receiveShadow>
        <ringGeometry args={[showBasementPit ? 31 : 0.1, 760, 48]} />
        <meshStandardMaterial color={groundColor} roughness={0.95} metalness={0.05} />
      </mesh>

      {/* === LAYER 2: CRISP ASPHALT AVENUES (y = -0.18, ZERO overlap with sidewalks or bedrock!) === */}
      <mesh position={[0, -0.18, 73]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
        <planeGeometry args={[20, 620]} />
        <meshStandardMaterial map={roadTex} roughness={0.92} />
      </mesh>
      <mesh position={[-53, -0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 620]} />
        <meshStandardMaterial map={roadTex} roughness={0.92} />
      </mesh>
      <mesh position={[53, -0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 620]} />
        <meshStandardMaterial map={roadTex} roughness={0.92} />
      </mesh>
      <mesh position={[0, -0.18, -42]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
        <planeGeometry args={[18, 620]} />
        <meshStandardMaterial map={roadTex} roughness={0.92} />
      </mesh>

      {/* === LAYER 3: RAISED CONCRETE PLAZA SIDEWALKS (strictly outside tower podium z = -19..+19 to prevent Z-fighting!) === */}
      {!showBasementPit && (
        <>
          {/* Front plaza connecting tower entrance (z=19.2) to Grand Central (z=33.5) and 42nd St (z=61.5) */}
          <mesh position={[0, -0.06, 40.3]} receiveShadow>
            <boxGeometry args={[86, 0.2, 42.2]} />
            <meshStandardMaterial map={sidewalkTex} color={night ? '#475569' : '#c6cbd2'} roughness={0.86} />
          </mesh>
          {/* Rear plaza apron behind tower (z=-32..-19.2) */}
          <mesh position={[0, -0.06, -25.6]} receiveShadow>
            <boxGeometry args={[86, 0.2, 12.8]} />
            <meshStandardMaterial map={sidewalkTex} color={night ? '#475569' : '#c6cbd2'} roughness={0.86} />
          </mesh>
          {/* Side aprons flanking MetLife podium */}
          {[-36.5, 36.5].map((sx) => (
            <mesh key={sx} position={[sx, -0.06, 0]} receiveShadow>
              <boxGeometry args={[13, 0.2, 38.4]} />
              <meshStandardMaterial map={sidewalkTex} color={night ? '#475569' : '#c6cbd2'} roughness={0.86} />
            </mesh>
          ))}
        </>
      )}
      {/* Curb edge border framing the tower front plaza */}
      <mesh position={[0, 0.05, 61.5]}>
        <boxGeometry args={[86.4, 0.14, 0.6]} />
        <meshStandardMaterial color="#334155" roughness={0.78} />
      </mesh>

      {/* === GRAND CENTRAL TERMINAL (z = +44, COMPLETELY SEPARATE from Stark Tower podium z = -19..+19!) === */}
      <group position={[0, 0.04, 44]} name="grand-central">
        {/* Main Beaux-Arts Limestone Volume */}
        <mesh position={[0, 9.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[58, 18.4, 21]} />
          <meshStandardMaterial map={gctStoneTex} color={night ? '#8a8275' : '#dfd3bc'} roughness={0.72} metalness={0.08} />
        </mesh>
        {/* Stepped Cornice Rim */}
        <mesh position={[0, 18.6, 0]}>
          <boxGeometry args={[60.5, 1.3, 23]} />
          <meshStandardMaterial color={night ? '#6e6659' : '#cfc2aa'} roughness={0.68} />
        </mesh>
        {/* Iconic Oxidized Copper-Green Mansard Roof */}
        <mesh position={[0, 20.9, 0]}>
          <boxGeometry args={[56, 3.4, 19.5]} />
          <meshStandardMaterial color="#467a6c" roughness={0.58} metalness={0.32} />
        </mesh>
        {/* Roof crest balustrade */}
        <mesh position={[0, 22.8, 0]}>
          <boxGeometry args={[52, 0.6, 15]} />
          <meshStandardMaterial color="#355f54" roughness={0.6} metalness={0.35} />
        </mesh>
        {/* Three Monumental Arched Windows + Limestone Columns (South 42nd St face!) */}
        {[-15, 0, 15].map((wx) => (
          <group key={wx} position={[wx, 9.5, 10.6]}>
            <mesh>
              <boxGeometry args={[7.2, 11.5, 0.45]} />
              <meshStandardMaterial
                color="#fef3c7"
                emissive="#fbbf24"
                emissiveIntensity={night ? 1.55 : 0.35}
                roughness={0.25}
              />
            </mesh>
            {/* Window mullions */}
            <mesh position={[0, 0, 0.25]}>
              <boxGeometry args={[0.35, 11.5, 0.16]} />
              <meshStandardMaterial color="#2c353e" />
            </mesh>
          </group>
        ))}
        {/* Paired Corinthian facade columns */}
        {[-22, -8, 8, 22].map((cx) => (
          <mesh key={cx} position={[cx, 9.2, 11.0]}>
            <cylinderGeometry args={[0.95, 1.05, 17.5, 12]} />
            <meshStandardMaterial color={night ? '#78716c' : '#e5dbc6'} roughness={0.68} />
          </mesh>
        ))}
        {/* Iconic Tiffany Clock Medallion crowning 42nd St facade */}
        <group position={[0, 19.8, 11.2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[2.3, 2.5, 1.2, 24]} />
            <meshStandardMaterial color="#4a4640" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.65, 1.65, 0.18, 24]} />
            <meshStandardMaterial color="#fef9c3" emissive="#fde68a" emissiveIntensity={night ? 2.0 : 0.55} />
          </mesh>
        </group>

        {/* Twin Park Avenue Elevated Viaduct Ramps flanking Grand Central */}
        {[-35, 35].map((vx) => (
          <group key={vx} position={[vx, 0, -14]}>
            <mesh position={[0, 5.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[8.5, 1.1, 68]} />
              <meshStandardMaterial color="#525c68" roughness={0.78} />
            </mesh>
            {[-26, -8, 10, 26].map((pz) => (
              <mesh key={pz} position={[0, 2.6, pz]}>
                <boxGeometry args={[6.8, 5.2, 1.8]} />
                <meshStandardMaterial color="#3f4752" roughness={0.82} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Crisp Streetlamps lining the front 42nd St plaza */}
        {[-26, -13, 13, 26].map((lx) => (
          <group key={lx} position={[lx, 0, 16.5]}>
            <mesh position={[0, 3.2, 0]}>
              <cylinderGeometry args={[0.14, 0.2, 6.4, 8]} />
              <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.35} />
            </mesh>
            <mesh position={[0, 6.6, 0]}>
              <sphereGeometry args={[0.38, 10, 10]} />
              <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={night ? 2.6 : 0.5} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Animated Street Traffic (yellow NYC cabs & sedans) */}
      <instancedMesh ref={trafficRef} args={[undefined, undefined, TRAFFIC_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial emissive="#fef08a" emissiveIntensity={night ? 0.38 : 0.08} roughness={0.38} metalness={0.35} />
      </instancedMesh>

      {/* Chrysler Building (East-Northeast Art Deco crown!) */}
      <group position={[210, -0.45, -38]} name="chrysler-building">
        <mesh position={[0, 48, 0]} castShadow>
          <boxGeometry args={[42, 96, 42]} />
          <meshStandardMaterial map={cityTex} color="#aba497" roughness={0.58} metalness={0.22} />
        </mesh>
        <mesh position={[0, 165, 0]} castShadow>
          <boxGeometry args={[28, 145, 28]} />
          <meshStandardMaterial map={cityTex} color="#c2bbb0" roughness={0.52} metalness={0.28} />
        </mesh>
        {[0, 1, 2, 3, 4].map((tier) => (
          <mesh key={tier} position={[0, 240 + tier * 8.5, 0]}>
            <cylinderGeometry args={[13 - tier * 2.1, 15 - tier * 2.2, 8.2, 16]} />
            <meshStandardMaterial
              color="#e2e8f0"
              emissive="#fef3c7"
              emissiveIntensity={night ? 1.15 : 0.25}
              metalness={0.86}
              roughness={0.18}
            />
          </mesh>
        ))}
        <mesh position={[0, 304, 0]}>
          <coneGeometry args={[3.5, 48, 12]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.92} roughness={0.14} />
        </mesh>
      </group>

      {/* Empire State Building (South-Southwest!) */}
      <group position={[-195, -0.45, 245]} name="empire-state-building">
        <mesh position={[0, 28, 0]}>
          <boxGeometry args={[62, 56, 46]} />
          <meshStandardMaterial map={cityTex} color="#9e978b" roughness={0.7} />
        </mesh>
        <mesh position={[0, 178, 0]}>
          <boxGeometry args={[36, 255, 28]} />
          <meshStandardMaterial map={cityTex} color="#b5aea0" roughness={0.62} />
        </mesh>
        <mesh position={[0, 326, 0]}>
          <boxGeometry args={[22, 42, 18]} />
          <meshStandardMaterial color="#cbd5e1" emissive="#38bdf8" emissiveIntensity={night ? 0.8 : 0.15} roughness={0.4} />
        </mesh>
        <mesh position={[0, 378, 0]}>
          <cylinderGeometry args={[2.2, 4.5, 64, 14]} />
          <meshStandardMaterial color="#f8fafc" emissive="#fef3c7" emissiveIntensity={night ? 1.4 : 0.3} metalness={0.8} />
        </mesh>
      </group>

      {/* 220 Sharp Instanced Surrounding Midtown Skyscrapers */}
      <instancedMesh ref={towersRef} args={[undefined, undefined, towerData.length]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={cityTex}
          emissive={night ? '#fbbf24' : '#38bdf8'}
          emissiveMap={cityTex}
          emissiveIntensity={night ? 0.52 : sunset ? 0.18 : 0.05}
          roughness={0.46}
          metalness={0.42}
        />
      </instancedMesh>

      {/* East River + Suspension Bridge Silhouettes */}
      <group position={[540, -0.4, 0]} name="east-river">
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[260, 1100]} />
          <meshPhysicalMaterial
            color={night ? '#04142b' : '#0f4470'}
            roughness={0.14}
            metalness={0.85}
            reflectivity={0.95}
          />
        </mesh>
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
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.38, -370]}>
          <planeGeometry args={[430, 230]} />
          <meshStandardMaterial color={night ? '#0d2b1c' : '#245e36'} roughness={0.96} />
        </mesh>
        <instancedMesh ref={treesRef} args={[undefined, undefined, 252]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={night ? '#144028' : '#2f7242'} roughness={0.9} />
        </instancedMesh>
      </group>

      {/* Subtle distant clouds high above horizon */}
      <group ref={cloudsRef}>
        {[
          [210, 320, -190, 56],
          [-240, 340, -210, 68],
          [220, 350, 220, 54],
          [-210, 305, 250, 62],
        ].map(([cx, cy, cz, cs], i) => (
          <mesh key={i} position={[cx, cy, cz]} scale={[cs, cs * 0.2, cs * 0.58]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial
              color={night ? '#1e293b' : sunset ? '#fed7aa' : '#f1f5f9'}
              transparent
              opacity={night ? 0.1 : sunset ? 0.16 : 0.18}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Distant circling helicopter beacon */}
      <group ref={heliRef}>
        <mesh>
          <sphereGeometry args={[1.0, 8, 8]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={3.0} toneMapped={false} />
        </mesh>
        <mesh position={[3, 0, 0]}>
          <sphereGeometry args={[0.75, 8, 8]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={2.6} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};
