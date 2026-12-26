import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOR_MANIFEST } from '../data/floorManifest';
import {
  FLOOR_HEIGHT,
  getFloorFootprint,
  getFloorY,
  SPIRE_TOP_Y,
  TOWER_APEX_Y,
} from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { SignageMode, TimeOfDay } from '../types/tower';
import { getFacadeWindowTexture } from '../utils/textures';

interface ExteriorShellProps {
  timeOfDay: TimeOfDay;
}

/** Crisp 3D geometric STARK architectural letters (offline-safe, extruded depth, emissive bloom). */
const StarkLetters3D: React.FC<{ color: string; emissiveIntensity: number }> = ({ color, emissiveIntensity }) => {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#e0f7ff',
        emissive: new THREE.Color(color),
        emissiveIntensity,
        roughness: 0.15,
        metalness: 0.3,
        toneMapped: false,
      }),
    [color, emissiveIntensity],
  );

  useEffect(() => () => mat.dispose(), [mat]);

  const stroke = 0.68;
  const h = 4.6;
  const w = 3.0;
  const d = 0.65;
  const bar = (x: number, y: number, bw: number, bh: number, rotZ = 0, key?: string) => (
    <mesh key={key} position={[x, y, 0]} rotation={[0, 0, rotZ]} material={mat}>
      <boxGeometry args={[bw, bh, d]} />
    </mesh>
  );

  return (
    <group>
      {/* Backing steel mounting rail */}
      <mesh position={[0, 0, -0.35]}>
        <boxGeometry args={[21.5, 0.7, 0.45]} />
        <meshStandardMaterial color="#111827" metalness={0.85} roughness={0.3} />
      </mesh>
      {/* S */}
      <group position={[-8.6, 0, 0]}>
        {bar(0, h / 2 - stroke / 2, w, stroke, 0, 's1')}
        {bar(0, 0, w, stroke, 0, 's2')}
        {bar(0, -h / 2 + stroke / 2, w, stroke, 0, 's3')}
        {bar(-w / 2 + stroke / 2, h / 4, stroke, h / 2, 0, 's4')}
        {bar(w / 2 - stroke / 2, -h / 4, stroke, h / 2, 0, 's5')}
      </group>
      {/* T */}
      <group position={[-4.3, 0, 0]}>
        {bar(0, h / 2 - stroke / 2, w + 0.3, stroke, 0, 't1')}
        {bar(0, 0, stroke, h, 0, 't2')}
      </group>
      {/* A */}
      <group position={[0, 0, 0]}>
        {bar(-0.78, -0.05, stroke, h * 1.04, -0.27, 'a1')}
        {bar(0.78, -0.05, stroke, h * 1.04, 0.27, 'a2')}
        {bar(0, -0.45, w * 0.72, stroke * 0.9, 0, 'a3')}
      </group>
      {/* R */}
      <group position={[4.3, 0, 0]}>
        {bar(-w / 2 + stroke / 2, 0, stroke, h, 0, 'r1')}
        {bar(0, h / 2 - stroke / 2, w, stroke, 0, 'r2')}
        {bar(0, 0.15, w, stroke, 0, 'r3')}
        {bar(w / 2 - stroke / 2, h / 4 + 0.1, stroke, h / 2, 0, 'r4')}
        {bar(0.55, -1.1, stroke, h * 0.58, 0.52, 'r5')}
      </group>
      {/* K */}
      <group position={[8.6, 0, 0]}>
        {bar(-w / 2 + stroke / 2, 0, stroke, h, 0, 'k1')}
        {bar(0.35, 1.02, stroke, h * 0.65, -0.68, 'k2')}
        {bar(0.45, -1.02, stroke, h * 0.68, 0.62, 'k3')}
      </group>
    </group>
  );
};

/** Iconic Avengers circular "A" emblem mounted cleanly on the upper crown. */
const AvengersEmblem3D: React.FC<{ color: string; emissiveIntensity: number }> = ({ color, emissiveIntensity }) => {
  return (
    <group>
      <mesh>
        <torusGeometry args={[4.4, 0.55, 14, 48]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.15]}>
        <torusGeometry args={[3.78, 0.16, 10, 48]} />
        <meshStandardMaterial color="#e0f7ff" emissive={color} emissiveIntensity={emissiveIntensity} toneMapped={false} />
      </mesh>
      {/* Diagonal left leg extending below circle */}
      <mesh position={[-1.35, -0.35, 0.28]} rotation={[0, 0, -0.34]}>
        <boxGeometry args={[1.05, 9.6, 0.7]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.22} emissive={color} emissiveIntensity={emissiveIntensity * 0.45} />
      </mesh>
      {/* Vertical right pillar */}
      <mesh position={[1.45, 0.2, 0.28]}>
        <boxGeometry args={[1.05, 7.6, 0.7]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.22} emissive={color} emissiveIntensity={emissiveIntensity * 0.45} />
      </mesh>
      {/* Crossbar arrow */}
      <mesh position={[0.3, -1.0, 0.45]}>
        <boxGeometry args={[3.8, 0.82, 0.55]} />
        <meshStandardMaterial color="#e0f7ff" emissive={color} emissiveIntensity={emissiveIntensity} toneMapped={false} />
      </mesh>
      <mesh position={[2.25, -1.0, 0.45]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[1.05, 1.05, 0.56]} />
        <meshStandardMaterial color="#e0f7ff" emissive={color} emissiveIntensity={emissiveIntensity} toneMapped={false} />
      </mesh>
    </group>
  );
};

const SignageMount: React.FC<{ mode: SignageMode; night: boolean; lockdown: boolean }> = ({ mode, night, lockdown }) => {
  const color = lockdown ? '#ef4444' : '#38bdf8';
  const intensity = night ? 2.6 : 1.7;
  // Mount prominently on the upper cantilevered shoulder (+Z facade, above Landing Pad at F80)
  return (
    <group position={[-1.0, getFloorY(84) + 1.8, 12.6]}>
      {mode === 'STARK' ? (
        <StarkLetters3D color={color} emissiveIntensity={intensity} />
      ) : (
        <AvengersEmblem3D color={color} emissiveIntensity={intensity} />
      )}
    </group>
  );
};

/** Instanced 93-floor architectural slabs, inactive glow bands & exterior curtain wall glass. */
export const ExteriorShell: React.FC<ExteriorShellProps> = ({ timeOfDay }) => {
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const signageMode = useTowerStore((s) => s.signageMode);
  const lockdown = useTowerStore((s) => s.lockdown);
  const setActiveFloor = useTowerStore((s) => s.setActiveFloor);

  const night = timeOfDay === 'night';
  const slabMeshRef = useRef<THREE.InstancedMesh>(null);
  const coreGlowRef = useRef<THREE.InstancedMesh>(null);
  const mullionRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const aboveFloors = useMemo(() => FLOOR_MANIFEST.filter((f) => f.floor >= 1), []);
  const facadeTex = useMemo(() => getFacadeWindowTexture(night), [night]);

  const tempObj = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  // Populate 93 architectural floor plates + subtle glowing inner bands
  useEffect(() => {
    const slabs = slabMeshRef.current;
    const glows = coreGlowRef.current;
    if (!slabs || !glows) return;

    aboveFloors.forEach((f, idx) => {
      const fp = getFloorFootprint(f.floor);
      const y = getFloorY(f.floor);
      tempObj.position.set(fp.offsetX, y + 0.14, fp.offsetZ);
      tempObj.rotation.set(0, 0, 0);
      tempObj.scale.set(fp.width, 0.28, fp.depth);
      tempObj.updateMatrix();
      slabs.setMatrixAt(idx, tempObj.matrix);

      // Subtle glowing plate visible through facade for inactive floors
      const isFocused = Math.abs(f.floor - activeFloor) <= 1;
      tempObj.position.set(fp.offsetX, y + FLOOR_HEIGHT * 0.5, fp.offsetZ);
      tempObj.scale.set(
        isFocused ? 0.001 : fp.width - 1.2,
        isFocused ? 0.001 : FLOOR_HEIGHT - 0.52,
        isFocused ? 0.001 : fp.depth - 1.2,
      );
      tempObj.updateMatrix();
      glows.setMatrixAt(idx, tempObj.matrix);

      if (lockdown) {
        tempColor.set('#7f1d1d');
      } else if (f.floor === activeFloor) {
        tempColor.set('#38bdf8');
      } else {
        tempColor.set(f.windowGlowColor).multiplyScalar(night ? 0.52 : 0.26);
      }
      glows.setColorAt(idx, tempColor);
    });
    slabs.instanceMatrix.needsUpdate = true;
    glows.instanceMatrix.needsUpdate = true;
    if (glows.instanceColor) glows.instanceColor.needsUpdate = true;
  }, [aboveFloors, activeFloor, night, lockdown, tempObj, tempColor]);

  // Vertical curtain-wall structural mullions (GPU Instanced!)
  const mullionCount = 48;
  useEffect(() => {
    const m = mullionRef.current;
    if (!m) return;
    let i = 0;
    const h = TOWER_APEX_Y - 18;
    const perimeter: Array<[number, number]> = [];
    for (let k = -5; k <= 5; k++) {
      perimeter.push([k * 3.8, 15.6]);
      perimeter.push([k * 3.8, -15.6]);
    }
    for (let k = -4; k <= 4; k++) {
      perimeter.push([-22.8, k * 3.4]);
      perimeter.push([22.8, k * 3.4]);
    }
    for (const [x, z] of perimeter) {
      if (i >= mullionCount) break;
      const distRatio = Math.max(0.55, 1 - Math.abs(x) / 42);
      const mh = Math.min(h, 240 * distRatio + 58);
      tempObj.position.set(x, mh / 2, z);
      tempObj.rotation.set(0, 0, 0);
      tempObj.scale.set(0.32, mh, 0.36);
      tempObj.updateMatrix();
      m.setMatrixAt(i++, tempObj.matrix);
    }
    m.count = i;
    m.instanceMatrix.needsUpdate = true;
  }, [tempObj]);

  useFrame(({ clock }) => {
    if (beaconRef.current) {
      const pulse = 0.6 + Math.sin(clock.elapsedTime * 3.2) * 0.4;
      const mat = beaconRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = pulse * 3.2;
    }
  });

  // Exterior glass opacity responds smoothly to Cutaway/X-Ray slider
  const glassOpacity = Math.max(0.06, (night ? 0.56 : 0.46) * (1 - cutawayAmount * 0.88));
  const glowBandOpacity = Math.max(0.04, (night ? 0.65 : 0.25) * (1 - cutawayAmount * 0.92));

  // Stepped tier curtain-wall shells (5 clean bands matching getFloorFootprint)
  const tiers = useMemo(
    () => [
      { id: 't1', y0: 0, y1: getFloorY(6), w: 54.2, d: 42.2, ox: 0, oz: 0 },
      { id: 't2', y0: getFloorY(6), y1: getFloorY(36), w: 46.2, d: 34.2, ox: 0, oz: 0 },
      { id: 't3', y0: getFloorY(36), y1: getFloorY(56), w: 42.2, d: 31.2, ox: -0.4, oz: -0.3 },
      { id: 't4', y0: getFloorY(56), y1: getFloorY(76), w: 36.4, d: 27.6, ox: -0.9, oz: -0.5 },
      { id: 't5', y0: getFloorY(76), y1: getFloorY(82), w: 31.4, d: 25.0, ox: -1.0, oz: -0.6 },
      { id: 't6', y0: getFloorY(82), y1: TOWER_APEX_Y, w: 24.4, d: 19.2, ox: -2.0, oz: -1.1 },
    ],
    [],
  );

  return (
    <group name="stark-tower-exterior">
      {/* 93 Instanced Floor Slabs (click any exterior slab rim to jump straight to that floor!) */}
      <instancedMesh
        ref={slabMeshRef}
        args={[undefined, undefined, aboveFloors.length]}
        castShadow
        receiveShadow
        onClick={(e) => {
          if (typeof e.instanceId === 'number') {
            e.stopPropagation();
            const f = aboveFloors[e.instanceId];
            if (f) setActiveFloor(f.floor, true);
          }
        }}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#182230" metalness={0.85} roughness={0.32} />
      </instancedMesh>

      {/* Lightweight glowing inner plates for inactive floors */}
      <instancedMesh ref={coreGlowRef} args={[undefined, undefined, aboveFloors.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial transparent opacity={glowBandOpacity} depthWrite={false} />
      </instancedMesh>

      {/* Tiered Blue-Tinted Reflective Curtain Wall Glass */}
      {tiers.map((t) => {
        const h = t.y1 - t.y0;
        const hiddenBackFace = cutawayAmount > 0.45;
        return (
          <group key={t.id} position={[t.ox, t.y0 + h / 2, t.oz]}>
            <mesh>
              <boxGeometry args={[t.w, h, t.d]} />
              <meshPhysicalMaterial
                map={facadeTex}
                color={lockdown ? '#450a0a' : '#2e6fa3'}
                transparent
                opacity={hiddenBackFace ? glassOpacity * 0.65 : glassOpacity}
                roughness={0.12}
                metalness={0.68}
                reflectivity={0.9}
                depthWrite={false}
                side={THREE.FrontSide}
              />
            </mesh>
            {/* Thin glowing horizontal setback rim */}
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[t.w + 0.35, 0.28, t.d + 0.35]} />
              <meshStandardMaterial
                color={lockdown ? '#ef4444' : '#38bdf8'}
                emissive={lockdown ? '#ef4444' : '#0ea5e9'}
                emissiveIntensity={night ? 1.5 : 0.7}
                roughness={0.25}
                metalness={0.7}
              />
            </mesh>
          </group>
        );
      })}

      {/* Instanced Vertical Mullions */}
      <instancedMesh ref={mullionRef} args={[undefined, undefined, mullionCount]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.88}
          roughness={0.28}
          transparent={cutawayAmount > 0.5}
          opacity={cutawayAmount > 0.5 ? 0.32 : 1}
        />
      </instancedMesh>

      {/* Iconic Diagonal Exoskeleton Ribs & Cyan Edge Fins */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 19.6, 148, 9.5]} rotation={[0, 0, side * -0.042]}>
            <boxGeometry args={[1.45, 296, 2.2]} />
            <meshStandardMaterial color="#141e2e" metalness={0.9} roughness={0.26} />
          </mesh>
          <mesh position={[side * 18.85, 148, 10.65]} rotation={[0, 0, side * -0.042]}>
            <boxGeometry args={[0.28, 294, 0.35]} />
            <meshStandardMaterial
              color={lockdown ? '#ef4444' : '#38bdf8'}
              emissive={lockdown ? '#ef4444' : '#22d3ee'}
              emissiveIntensity={night ? 2.2 : 1.1}
              toneMapped={false}
            />
          </mesh>
          {/* Rear angled spine rib */}
          <mesh position={[side * 18.2, 162, -13.5]} rotation={[0, 0, side * -0.036]}>
            <boxGeometry args={[1.2, 320, 1.8]} />
            <meshStandardMaterial color="#111a28" metalness={0.88} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Razor-Sharp Asymmetrical Sloped Upper Spire Crown (above F93) */}
      <group position={[-2.6, TOWER_APEX_Y, -1.2]}>
        <mesh position={[0, 13, 0]} rotation={[0, 0, 0.28]}>
          <boxGeometry args={[16, 26, 2.8]} />
          <meshStandardMaterial color="#131e30" metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh position={[-3.2, 16, 1.55]} rotation={[0, 0, 0.28]}>
          <boxGeometry args={[15, 0.45, 0.45]} />
          <meshStandardMaterial
            color={lockdown ? '#ef4444' : '#38bdf8'}
            emissive={lockdown ? '#ef4444' : '#38bdf8'}
            emissiveIntensity={night ? 2.6 : 1.4}
            toneMapped={false}
          />
        </mesh>
        {/* Slanted glass sail fin */}
        <mesh position={[2.8, 10, 0]} rotation={[0, 0, 0.28]}>
          <boxGeometry args={[10, 20, 10]} />
          <meshPhysicalMaterial
            color="#226699"
            transparent
            opacity={0.38}
            roughness={0.08}
            metalness={0.75}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Aviation warning beacon at spire apex */}
      <mesh ref={beaconRef} position={[-7.8, SPIRE_TOP_Y, -1.2]}>
        <sphereGeometry args={[0.85, 16, 16]} />
        <meshStandardMaterial color="#ff4444" emissive="#ef4444" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>

      {/* Giant Illuminated STARK or Avengers "A" Crown Signage */}
      <SignageMount mode={signageMode} night={night} lockdown={lockdown} />

      {/* Highlight ring around currently selected active floor */}
      {(() => {
        const fp = getFloorFootprint(activeFloor);
        const y = getFloorY(activeFloor);
        return (
          <mesh position={[fp.offsetX, y + 0.16, fp.offsetZ]}>
            <boxGeometry args={[fp.width + 0.9, 0.34, fp.depth + 0.9]} />
            <meshBasicMaterial color={lockdown ? '#ef4444' : '#22d3ee'} wireframe transparent opacity={0.6} />
          </mesh>
        );
      })()}
    </group>
  );
};
