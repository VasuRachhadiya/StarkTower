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
import { getMetLifeFacadeTexture, getStarkGlassTexture } from '../utils/textures';

interface ExteriorShellProps {
  timeOfDay: TimeOfDay;
}

/** Build an authentic chamfered octagonal MetLife / 200 Park Ave footprint shape. */
function makeOctagonShape(w: number, d: number, chamfer: number): THREE.Shape {
  const hw = w / 2;
  const hd = d / 2;
  const c = Math.min(chamfer, hw * 0.4, hd * 0.4);
  const s = new THREE.Shape();
  s.moveTo(-hw + c, -hd);
  s.lineTo(hw - c, -hd);
  s.lineTo(hw, -hd + c);
  s.lineTo(hw, hd - c);
  s.lineTo(hw - c, hd);
  s.lineTo(-hw + c, hd);
  s.lineTo(-hw, hd - c);
  s.lineTo(-hw, -hd + c);
  s.closePath();
  return s;
}

/** Crisp 3D geometric STARK architectural letters (Avengers 2012 iconic cyan-white glow). */
const StarkLetters3D: React.FC<{ color: string; emissiveIntensity: number }> = ({ color, emissiveIntensity }) => {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f0fbff',
        emissive: new THREE.Color(color),
        emissiveIntensity,
        roughness: 0.12,
        metalness: 0.25,
        toneMapped: false,
      }),
    [color, emissiveIntensity],
  );
  useEffect(() => () => mat.dispose(), [mat]);

  const stroke = 0.72;
  const h = 4.9;
  const w = 3.2;
  const d = 0.7;
  const bar = (x: number, y: number, bw: number, bh: number, rotZ = 0, key?: string) => (
    <mesh key={key} position={[x, y, 0]} rotation={[0, 0, rotZ]} material={mat}>
      <boxGeometry args={[bw, bh, d]} />
    </mesh>
  );

  return (
    <group>
      <mesh position={[0, 0, -0.4]}>
        <boxGeometry args={[22.8, 0.85, 0.5]} />
        <meshStandardMaterial color="#0f172a" metalness={0.88} roughness={0.28} />
      </mesh>
      {/* S */}
      <group position={[-8.8, 0, 0]}>
        {bar(0, h / 2 - stroke / 2, w, stroke, 0, 's1')}
        {bar(0, 0, w, stroke, 0, 's2')}
        {bar(0, -h / 2 + stroke / 2, w, stroke, 0, 's3')}
        {bar(-w / 2 + stroke / 2, h / 4, stroke, h / 2, 0, 's4')}
        {bar(w / 2 - stroke / 2, -h / 4, stroke, h / 2, 0, 's5')}
      </group>
      {/* T */}
      <group position={[-4.4, 0, 0]}>
        {bar(0, h / 2 - stroke / 2, w + 0.35, stroke, 0, 't1')}
        {bar(0, 0, stroke, h, 0, 't2')}
      </group>
      {/* A */}
      <group position={[0, 0, 0]}>
        {bar(-0.82, -0.05, stroke, h * 1.04, -0.27, 'a1')}
        {bar(0.82, -0.05, stroke, h * 1.04, 0.27, 'a2')}
        {bar(0, -0.48, w * 0.72, stroke * 0.9, 0, 'a3')}
      </group>
      {/* R */}
      <group position={[4.4, 0, 0]}>
        {bar(-w / 2 + stroke / 2, 0, stroke, h, 0, 'r1')}
        {bar(0, h / 2 - stroke / 2, w, stroke, 0, 'r2')}
        {bar(0, 0.16, w, stroke, 0, 'r3')}
        {bar(w / 2 - stroke / 2, h / 4 + 0.1, stroke, h / 2, 0, 'r4')}
        {bar(0.58, -1.16, stroke, h * 0.58, 0.52, 'r5')}
      </group>
      {/* K */}
      <group position={[8.8, 0, 0]}>
        {bar(-w / 2 + stroke / 2, 0, stroke, h, 0, 'k1')}
        {bar(0.38, 1.08, stroke, h * 0.65, -0.68, 'k2')}
        {bar(0.48, -1.08, stroke, h * 0.68, 0.62, 'k3')}
      </group>
    </group>
  );
};

/** Iconic Avengers circular "A" emblem mounted proudly on the angled upper shield (Age of Ultron). */
const AvengersEmblem3D: React.FC<{ color: string; emissiveIntensity: number }> = ({ color, emissiveIntensity }) => (
  <group scale={1.32}>
    <mesh>
      <torusGeometry args={[4.4, 0.62, 16, 56]} />
      <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
    </mesh>
    <mesh position={[0, 0, 0.22]}>
      <torusGeometry args={[3.72, 0.18, 10, 56]} />
      <meshStandardMaterial color="#e0faff" emissive={color} emissiveIntensity={emissiveIntensity} toneMapped={false} />
    </mesh>
    {/* Extended diagonal left leg */}
    <mesh position={[-1.4, -0.4, 0.34]} rotation={[0, 0, -0.34]}>
      <boxGeometry args={[1.12, 10.2, 0.72]} />
      <meshStandardMaterial color="#f1f5f9" metalness={0.86} roughness={0.2} emissive={color} emissiveIntensity={emissiveIntensity * 0.55} />
    </mesh>
    {/* Vertical right leg */}
    <mesh position={[1.5, 0.22, 0.34]}>
      <boxGeometry args={[1.12, 7.8, 0.72]} />
      <meshStandardMaterial color="#f1f5f9" metalness={0.86} roughness={0.2} emissive={color} emissiveIntensity={emissiveIntensity * 0.55} />
    </mesh>
    {/* Crossbar arrow */}
    <mesh position={[0.35, -1.0, 0.56]}>
      <boxGeometry args={[4.0, 0.88, 0.52]} />
      <meshStandardMaterial color="#e0faff" emissive={color} emissiveIntensity={emissiveIntensity} toneMapped={false} />
    </mesh>
    <mesh position={[2.35, -1.0, 0.56]} rotation={[0, 0, Math.PI / 4]}>
      <boxGeometry args={[1.1, 1.1, 0.54]} />
      <meshStandardMaterial color="#e0faff" emissive={color} emissiveIntensity={emissiveIntensity} toneMapped={false} />
    </mesh>
  </group>
);

const SignageMount: React.FC<{ mode: SignageMode; night: boolean; lockdown: boolean }> = ({ mode, night, lockdown }) => {
  const color = lockdown ? '#ef4444' : '#38bdf8';
  const intensity = night ? 2.5 : 1.85;
  return (
    <group position={[-2.2, getFloorY(86) + 2.2, 10.85]}>
      {mode === 'STARK' ? (
        <StarkLetters3D color={color} emissiveIntensity={intensity} />
      ) : (
        <AvengersEmblem3D color={color} emissiveIntensity={intensity} />
      )}
    </group>
  );
};

/**
 * Authentic MCU Stark Tower / Avengers Tower Exterior Shell:
 * - Lower 59 stories: Iconic bulky octagonal MetLife / 200 Park Ave limestone-and-glass massing
 * - Mid-crown neck (F59–F64): Brushed gunmetal collar + glowing recessed cyan Arc Reactor power ring
 * - Upper 34 stories: Sleek cool-blue glass box wrapped by sweeping diagonal titanium exoskeleton shrouds
 * - Asymmetrical razor-sharp slanted crown spire crest soaring above F93
 * - Interactive 93 instanced floor slabs + X-Ray / Cutaway fading
 */
export const ExteriorShell: React.FC<ExteriorShellProps> = ({ timeOfDay }) => {
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const signageMode = useTowerStore((s) => s.signageMode);
  const lockdown = useTowerStore((s) => s.lockdown);
  const setActiveFloor = useTowerStore((s) => s.setActiveFloor);

  const night = timeOfDay === 'night';
  const slabMeshRef = useRef<THREE.InstancedMesh>(null);
  const coreGlowRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const aboveFloors = useMemo(() => FLOOR_MANIFEST.filter((f) => f.floor >= 1), []);
  const metLifeTex = useMemo(() => getMetLifeFacadeTexture(night), [night]);
  const starkGlassTex = useMemo(() => getStarkGlassTexture(night), [night]);

  const tempObj = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  // Build crisp chamfered octagonal MetLife shaft geometry (F01–F59)
  const metLifeLowerGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(makeOctagonShape(54, 34, 8.2), {
      depth: getFloorY(58) - 18,
      bevelEnabled: false,
    });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  const metLifePodiumGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(makeOctagonShape(58, 38, 6.2), {
      depth: 18,
      bevelEnabled: false,
    });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  useEffect(() => {
    return () => {
      metLifeLowerGeo.dispose();
      metLifePodiumGeo.dispose();
    };
  }, [metLifeLowerGeo, metLifePodiumGeo]);

  // 93 Instanced floor slabs & lightweight interior glow bands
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

      const isFocused = Math.abs(f.floor - activeFloor) <= 1;
      tempObj.position.set(fp.offsetX, y + FLOOR_HEIGHT * 0.5, fp.offsetZ);
      tempObj.scale.set(
        isFocused ? 0.001 : fp.width - 1.4,
        isFocused ? 0.001 : FLOOR_HEIGHT - 0.52,
        isFocused ? 0.001 : fp.depth - 1.4,
      );
      tempObj.updateMatrix();
      glows.setMatrixAt(idx, tempObj.matrix);

      if (lockdown) {
        tempColor.set('#7f1d1d');
      } else if (f.floor === activeFloor) {
        tempColor.set('#38bdf8');
      } else {
        tempColor.set(f.windowGlowColor).multiplyScalar(night ? 0.45 : 0.22);
      }
      glows.setColorAt(idx, tempColor);
    });
    slabs.instanceMatrix.needsUpdate = true;
    glows.instanceMatrix.needsUpdate = true;
    if (glows.instanceColor) glows.instanceColor.needsUpdate = true;
  }, [aboveFloors, activeFloor, night, lockdown, tempObj, tempColor]);

  useFrame(({ clock }) => {
    if (beaconRef.current) {
      const pulse = 0.6 + Math.sin(clock.elapsedTime * 3.0) * 0.4;
      (beaconRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse * 2.8;
    }
  });

  const trimColor = lockdown ? '#ef4444' : '#38bdf8';
  const metLifeOpacity = Math.max(0.08, 1 - cutawayAmount * 0.9);
  const starkGlassOpacity = Math.max(0.08, (night ? 0.72 : 0.62) * (1 - cutawayAmount * 0.85));

  return (
    <group name="stark-tower-exterior">
      {/* 93 Instanced Floor Slabs (click any floor slab to jump there!) */}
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
        <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.34} />
      </instancedMesh>

      {/* Inactive Floor Subtle Interior Glow Bands */}
      <instancedMesh ref={coreGlowRef} args={[undefined, undefined, aboveFloors.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial
          transparent
          opacity={Math.max(0.03, (night ? 0.48 : 0.16) * (1 - cutawayAmount * 0.92))}
          depthWrite={false}
        />
      </instancedMesh>

      {/* === LOWER TOWER: AUTHENTIC OCTAGONAL METLIFE / 200 PARK AVE BASE (F01–F58) === */}
      {/* Base Podium (F01–F05, y = 0..18) */}
      <mesh geometry={metLifePodiumGeo} position={[0, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={metLifeTex}
          color={night ? '#64748b' : '#b8bcc2'}
          roughness={0.62}
          metalness={0.25}
          transparent={cutawayAmount > 0.08}
          opacity={metLifeOpacity}
          depthWrite={cutawayAmount <= 0.12}
        />
      </mesh>
      {/* Crisp podium cornice ring */}
      <mesh position={[0, 18.2, 0]}>
        <boxGeometry args={[57, 1.1, 36]} />
        <meshStandardMaterial color="#273140" metalness={0.75} roughness={0.35} />
      </mesh>

      {/* Octagonal MetLife Main Shaft (F06–F58) */}
      <mesh geometry={metLifeLowerGeo} position={[0, 18, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={metLifeTex}
          color={night ? '#64748b' : '#b0b5bc'}
          roughness={0.58}
          metalness={0.3}
          transparent={cutawayAmount > 0.08}
          opacity={metLifeOpacity}
          depthWrite={cutawayAmount <= 0.12}
        />
      </mesh>

      {/* Vertical heavy limestone/steel facade piers on MetLife shaft for architectural sharpness */}
      {[-22, -11, 0, 11, 22].map((px) => (
        <React.Fragment key={px}>
          <mesh position={[px, getFloorY(32), 17.15]}>
            <boxGeometry args={[1.1, getFloorY(58) - 18, 0.7]} />
            <meshStandardMaterial
              color={night ? '#3b434f' : '#9ca3af'}
              roughness={0.6}
              metalness={0.3}
              transparent={cutawayAmount > 0.2}
              opacity={metLifeOpacity}
            />
          </mesh>
          <mesh position={[px, getFloorY(32), -17.15]}>
            <boxGeometry args={[1.1, getFloorY(58) - 18, 0.7]} />
            <meshStandardMaterial
              color={night ? '#3b434f' : '#9ca3af'}
              roughness={0.6}
              metalness={0.3}
              transparent={cutawayAmount > 0.2}
              opacity={metLifeOpacity}
            />
          </mesh>
        </React.Fragment>
      ))}

      {/* === TRANSITION MECHANICAL COLLAR & ARC REACTOR ENERGY RING (F58–F62) === */}
      <group position={[-0.6, getFloorY(59), -0.4]}>
        <mesh>
          <boxGeometry args={[46, 8.5, 32]} />
          <meshStandardMaterial color="#182232" metalness={0.88} roughness={0.28} />
        </mesh>
        {/* Iconic recessed cyan power collar wrapping mid-crown transition */}
        <mesh position={[0, 4.4, 0]}>
          <boxGeometry args={[46.8, 0.9, 32.8]} />
          <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 2.4 : 1.5} toneMapped={false} />
        </mesh>
      </group>

      {/* === UPPER STARK GLASS SUPERSTRUCTURE (F60–F93) === */}
      <group position={[-1.0, 0, -0.5]}>
        {/* Lower R&D glass block (F60–F75) */}
        <mesh position={[0, (getFloorY(60) + getFloorY(76)) / 2, 0]} castShadow>
          <boxGeometry args={[38.5, getFloorY(76) - getFloorY(60), 28.5]} />
          <meshPhysicalMaterial
            map={starkGlassTex}
            color={lockdown ? '#7f1d1d' : '#4a8ec2'}
            transparent
            opacity={starkGlassOpacity}
            roughness={0.1}
            metalness={0.78}
            reflectivity={0.95}
            depthWrite={false}
          />
        </mesh>
        {/* Executive & Workshop glass block (F76–F82) */}
        <mesh position={[0, (getFloorY(76) + getFloorY(82)) / 2, 0]} castShadow>
          <boxGeometry args={[33.5, getFloorY(82) - getFloorY(76), 26]} />
          <meshPhysicalMaterial
            map={starkGlassTex}
            color={lockdown ? '#7f1d1d' : '#58a6df'}
            transparent
            opacity={starkGlassOpacity}
            roughness={0.08}
            metalness={0.82}
            reflectivity={0.95}
            depthWrite={false}
          />
        </mesh>
        {/* Tapered Penthouse & Avengers Quarters Crown Glass (F82–F93) */}
        <mesh position={[-1.2, (getFloorY(82) + TOWER_APEX_Y) / 2, -0.6]} castShadow>
          <boxGeometry args={[28, TOWER_APEX_Y - getFloorY(82), 22.5]} />
          <meshPhysicalMaterial
            map={starkGlassTex}
            color={lockdown ? '#7f1d1d' : '#65b4eb'}
            transparent
            opacity={starkGlassOpacity}
            roughness={0.08}
            metalness={0.84}
            reflectivity={0.95}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* === ICONIC SWEEPING ASYMMETRICAL TITANIUM EXOSKELETON SHROUDS & DIAGONAL FIN === */}
      <group>
        {/* Left-flank sweeping wing blade rising from MetLife roof past F93 into razor crest! */}
        <mesh position={[-17.2, 290, -1.5]} rotation={[0, 0, -0.11]} castShadow>
          <boxGeometry args={[3.6, 148, 26]} />
          <meshStandardMaterial color="#182334" metalness={0.9} roughness={0.22} />
        </mesh>
        {/* Glowing cyan edge tracing the soaring asymmetrical left blade */}
        <mesh position={[-15.3, 292, 11.4]} rotation={[0, 0, -0.11]}>
          <boxGeometry args={[0.42, 146, 0.5]} />
          <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 2.6 : 1.5} toneMapped={false} />
        </mesh>

        {/* Sweeping right-side diagonal exoskeleton brace framing the Penthouse & Pad */}
        <mesh position={[15.6, 268, 1.2]} rotation={[0, 0, 0.14]} castShadow>
          <boxGeometry args={[2.6, 112, 22]} />
          <meshStandardMaterial color="#1a2638" metalness={0.88} roughness={0.25} />
        </mesh>
        <mesh position={[14.3, 268, 12.1]} rotation={[0, 0, 0.14]}>
          <boxGeometry args={[0.38, 110, 0.48]} />
          <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 2.4 : 1.3} toneMapped={false} />
        </mesh>

        {/* Sloped razor-sharp upper crown roof hood overhanging toward the right */}
        <group position={[-3.2, TOWER_APEX_Y + 2, -1.2]}>
          <mesh position={[0, 12, 0]} rotation={[0, 0, 0.34]} castShadow>
            <boxGeometry args={[32, 18, 23]} />
            <meshStandardMaterial color="#162131" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[1.2, 20.5, 11.5]} rotation={[0, 0, 0.34]}>
            <boxGeometry args={[32.4, 0.6, 0.6]} />
            <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 2.8 : 1.6} toneMapped={false} />
          </mesh>
          {/* Twin antenna communication masts */}
          <mesh position={[-11, 27, -2]}>
            <cylinderGeometry args={[0.18, 0.42, 22, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
          </mesh>
          <mesh position={[-8.2, 24, 2]}>
            <cylinderGeometry args={[0.14, 0.32, 16, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
          </mesh>
        </group>

        {/* Glowing front architectural vertical Arc Reactor power spine inside crown */}
        <mesh position={[-1.0, 276, 12.8]}>
          <boxGeometry args={[0.55, 124, 0.45]} />
          <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 2.2 : 1.15} toneMapped={false} />
        </mesh>
      </group>

      {/* Aviation warning beacon at spire apex */}
      <mesh ref={beaconRef} position={[-14.2, SPIRE_TOP_Y + 12, -3.2]}>
        <sphereGeometry args={[0.85, 16, 16]} />
        <meshStandardMaterial color="#ff4444" emissive="#ef4444" emissiveIntensity={2.6} toneMapped={false} />
      </mesh>

      {/* Giant Illuminated STARK letters or Avengers "A" emblem */}
      <SignageMount mode={signageMode} night={night} lockdown={lockdown} />

      {/* Crisp subtle ring highlighting currently selected floor */}
      {(() => {
        const fp = getFloorFootprint(activeFloor);
        const y = getFloorY(activeFloor);
        return (
          <mesh position={[fp.offsetX, y + 0.16, fp.offsetZ]}>
            <boxGeometry args={[fp.width + 0.9, 0.36, fp.depth + 0.9]} />
            <meshBasicMaterial color={lockdown ? '#ef4444' : '#38bdf8'} wireframe transparent opacity={0.55} />
          </mesh>
        );
      })()}
    </group>
  );
};
