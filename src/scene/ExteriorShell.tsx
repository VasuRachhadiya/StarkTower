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

/** Sculpted sweeping aerodynamic upper shroud blade (signature Avengers Tower side profile!). */
function makeWingShroudGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // Draws in XY plane (X = tower horizontal, Y = height above F58 = y: 205..368)
  s.moveTo(-22, 0);
  s.lineTo(-14, 0);
  s.quadraticCurveTo(-13, 60, -15, 118);
  s.lineTo(-14, 152);
  s.lineTo(-18, 162); // razor top fin tip
  s.quadraticCurveTo(-24, 128, -24, 65);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 27, bevelEnabled: true, bevelSize: 0.45, bevelThickness: 0.45, bevelSegments: 2 });
  g.translate(0, 0, -13.5);
  return g;
}

/** Curved right-front crown hood wrapping asymmetrically over F93 like the movie skyline shot! */
function makeCrownHoodGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-18, 0);
  s.lineTo(15, -14);
  s.lineTo(15, -6);
  s.quadraticCurveTo(2, 6, -18, 16);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 24, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 2 });
  g.translate(0, 0, -12);
  return g;
}

/** Crisp glowing 3D geometric STARK architectural letters (no blur!). */
const StarkLetters3D: React.FC<{ color: string; night: boolean }> = ({ color, night }) => {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: new THREE.Color(color),
        emissiveIntensity: night ? 1.55 : 0.95,
        roughness: 0.14,
        metalness: 0.2,
      }),
    [color, night],
  );
  useEffect(() => () => mat.dispose(), [mat]);

  const stroke = 0.78;
  const h = 5.1;
  const w = 3.35;
  const d = 0.72;
  const bar = (x: number, y: number, bw: number, bh: number, rotZ = 0, key?: string) => (
    <mesh key={key} position={[x, y, 0]} rotation={[0, 0, rotZ]} material={mat}>
      <boxGeometry args={[bw, bh, d]} />
    </mesh>
  );

  return (
    <group>
      {/* Brushed steel horizontal mounting frame */}
      <mesh position={[0, 0, -0.42]}>
        <boxGeometry args={[24.0, 0.95, 0.55]} />
        <meshStandardMaterial color="#0f172a" metalness={0.88} roughness={0.28} />
      </mesh>
      <group position={[-9.1, 0, 0]}>
        {bar(0, h / 2 - stroke / 2, w, stroke, 0, 's1')}
        {bar(0, 0, w, stroke, 0, 's2')}
        {bar(0, -h / 2 + stroke / 2, w, stroke, 0, 's3')}
        {bar(-w / 2 + stroke / 2, h / 4, stroke, h / 2, 0, 's4')}
        {bar(w / 2 - stroke / 2, -h / 4, stroke, h / 2, 0, 's5')}
      </group>
      <group position={[-4.55, 0, 0]}>
        {bar(0, h / 2 - stroke / 2, w + 0.35, stroke, 0, 't1')}
        {bar(0, 0, stroke, h, 0, 't2')}
      </group>
      <group position={[0, 0, 0]}>
        {bar(-0.84, -0.05, stroke, h * 1.04, -0.27, 'a1')}
        {bar(0.84, -0.05, stroke, h * 1.04, 0.27, 'a2')}
        {bar(0, -0.5, w * 0.72, stroke * 0.9, 0, 'a3')}
      </group>
      <group position={[4.55, 0, 0]}>
        {bar(-w / 2 + stroke / 2, 0, stroke, h, 0, 'r1')}
        {bar(0, h / 2 - stroke / 2, w, stroke, 0, 'r2')}
        {bar(0, 0.16, w, stroke, 0, 'r3')}
        {bar(w / 2 - stroke / 2, h / 4 + 0.1, stroke, h / 2, 0, 'r4')}
        {bar(0.6, -1.2, stroke, h * 0.58, 0.52, 'r5')}
      </group>
      <group position={[9.1, 0, 0]}>
        {bar(-w / 2 + stroke / 2, 0, stroke, h, 0, 'k1')}
        {bar(0.4, 1.12, stroke, h * 0.65, -0.68, 'k2')}
        {bar(0.5, -1.12, stroke, h * 0.68, 0.62, 'k3')}
      </group>
    </group>
  );
};

/** Iconic Avengers circular "A" emblem mounted cleanly on the upper glass chest. */
const AvengersEmblem3D: React.FC<{ color: string; night: boolean }> = ({ color, night }) => (
  <group scale={1.45}>
    <mesh>
      <torusGeometry args={[4.4, 0.62, 16, 56]} />
      <meshStandardMaterial color="#d8e1eb" metalness={0.92} roughness={0.18} />
    </mesh>
    <mesh position={[0, 0, 0.25]}>
      <torusGeometry args={[3.72, 0.2, 10, 56]} />
      <meshStandardMaterial color="#e0faff" emissive={color} emissiveIntensity={night ? 1.7 : 1.0} />
    </mesh>
    <mesh position={[-1.4, -0.4, 0.36]} rotation={[0, 0, -0.34]}>
      <boxGeometry args={[1.12, 10.2, 0.72]} />
      <meshStandardMaterial color="#f8fafc" metalness={0.85} roughness={0.2} emissive={color} emissiveIntensity={night ? 0.5 : 0.2} />
    </mesh>
    <mesh position={[1.5, 0.22, 0.36]}>
      <boxGeometry args={[1.12, 7.8, 0.72]} />
      <meshStandardMaterial color="#f8fafc" metalness={0.85} roughness={0.2} emissive={color} emissiveIntensity={night ? 0.5 : 0.2} />
    </mesh>
    <mesh position={[0.35, -1.0, 0.58]}>
      <boxGeometry args={[4.0, 0.9, 0.52]} />
      <meshStandardMaterial color="#e0faff" emissive={color} emissiveIntensity={night ? 1.6 : 0.95} />
    </mesh>
    <mesh position={[2.35, -1.0, 0.58]} rotation={[0, 0, Math.PI / 4]}>
      <boxGeometry args={[1.1, 1.1, 0.54]} />
      <meshStandardMaterial color="#e0faff" emissive={color} emissiveIntensity={night ? 1.6 : 0.95} />
    </mesh>
  </group>
);

const SignageMount: React.FC<{ mode: SignageMode; night: boolean; lockdown: boolean }> = ({ mode, night, lockdown }) => {
  const color = lockdown ? '#ef4444' : '#38bdf8';
  return (
    <group position={[-2.2, getFloorY(86) + 2.5, 11.2]}>
      {mode === 'STARK' ? (
        <StarkLetters3D color={color} night={night} />
      ) : (
        <AvengersEmblem3D color={color} night={night} />
      )}
    </group>
  );
};

/**
 * Movie-accurate Stark Tower / Avengers Tower Exterior Shell:
 * CRITICAL FIXES:
 * 1. Floor slabs sit STRICTLY BELOW y=0.00 (center = fy - 0.14, height = 0.28 -> top = fy + 0.00),
 *    so FloorInterior floor finishes, marble, parking lines & furniture are NEVER buried or flickering!
 * 2. When visiting a floor in cutaway/interior/walk mode, the active floor's exterior glass slice is hidden
 *    cleanly so there is ZERO blurry glass sheet obscuring the room!
 * 3. Sculpted sweeping wing shrouds & curved upper crown hood match The Avengers (2012) & Age of Ultron!
 */
export const ExteriorShell: React.FC<ExteriorShellProps> = ({ timeOfDay }) => {
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const signageMode = useTowerStore((s) => s.signageMode);
  const lockdown = useTowerStore((s) => s.lockdown);
  const setActiveFloor = useTowerStore((s) => s.setActiveFloor);

  const night = timeOfDay === 'night';
  const slabMeshRef = useRef<THREE.InstancedMesh>(null);
  const glowMeshRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const aboveFloors = useMemo(() => FLOOR_MANIFEST.filter((f) => f.floor >= 1), []);
  const metLifeTex = useMemo(() => getMetLifeFacadeTexture(night), [night]);
  const starkGlassTex = useMemo(() => getStarkGlassTexture(night), [night]);

  const tempObj = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  // Build crisp chamfered octagonal MetLife shaft (F01–F58)
  const metLifePodiumGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(makeOctagonShape(58, 38, 6.2), { depth: 18, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const metLifeLowerGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(makeOctagonShape(54, 34, 8.2), { depth: getFloorY(58) - 18, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const wingShroudGeo = useMemo(() => makeWingShroudGeo(), []);
  const crownHoodGeo = useMemo(() => makeCrownHoodGeo(), []);

  useEffect(() => {
    return () => {
      metLifePodiumGeo.dispose();
      metLifeLowerGeo.dispose();
      wingShroudGeo.dispose();
      crownHoodGeo.dispose();
    };
  }, [metLifePodiumGeo, metLifeLowerGeo, wingShroudGeo, crownHoodGeo]);

  // 93 Instanced floor slabs strictly BELOW fy + 0.00 so interiors never clip/bury!
  useEffect(() => {
    const slabs = slabMeshRef.current;
    const glows = glowMeshRef.current;
    if (!slabs || !glows) return;

    aboveFloors.forEach((f, idx) => {
      const fp = getFloorFootprint(f.floor);
      const y = getFloorY(f.floor);
      // Top surface of structural slab == EXACTLY `y`!
      tempObj.position.set(fp.offsetX, y - 0.14, fp.offsetZ);
      tempObj.rotation.set(0, 0, 0);
      tempObj.scale.set(fp.width, 0.28, fp.depth);
      tempObj.updateMatrix();
      slabs.setMatrixAt(idx, tempObj.matrix);

      // Hide lightweight glow block for active +/- 1 floors so visited rooms are crystal sharp!
      const isNearActive = Math.abs(f.floor - activeFloor) <= 1;
      tempObj.position.set(fp.offsetX, y + FLOOR_HEIGHT * 0.5, fp.offsetZ);
      tempObj.scale.set(
        isNearActive ? 0.0001 : fp.width - 1.5,
        isNearActive ? 0.0001 : FLOOR_HEIGHT - 0.55,
        isNearActive ? 0.0001 : fp.depth - 1.5,
      );
      tempObj.updateMatrix();
      glows.setMatrixAt(idx, tempObj.matrix);

      tempColor.set(lockdown ? '#7f1d1d' : f.windowGlowColor).multiplyScalar(night ? 0.42 : 0.22);
      glows.setColorAt(idx, tempColor);
    });
    slabs.instanceMatrix.needsUpdate = true;
    glows.instanceMatrix.needsUpdate = true;
    if (glows.instanceColor) glows.instanceColor.needsUpdate = true;
  }, [aboveFloors, activeFloor, night, lockdown, tempObj, tempColor]);

  useFrame(({ clock }) => {
    if (beaconRef.current) {
      const p = 0.55 + Math.sin(clock.elapsedTime * 3.0) * 0.45;
      (beaconRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = p * 2.2;
    }
  });

  const trimColor = lockdown ? '#ef4444' : '#38bdf8';
  const hideOuterFacade = cutawayAmount > 0.42;
  const metLifeOpacity = hideOuterFacade ? Math.max(0.06, 0.25 * (1 - cutawayAmount)) : 1;
  const upperGlassOpacity = hideOuterFacade ? Math.max(0.05, 0.22 * (1 - cutawayAmount)) : night ? 0.72 : 0.62;

  return (
    <group name="stark-tower-exterior">
      {/* 93 Crisp Structural Floor Slabs (click any floor rim to visit!) */}
      <instancedMesh
        ref={slabMeshRef}
        args={[undefined, undefined, aboveFloors.length]}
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
        <meshStandardMaterial color="#1f2a3a" metalness={0.72} roughness={0.38} />
      </instancedMesh>

      {/* Lightweight Interior Window Glow for Inactive Floors */}
      {cutawayAmount < 0.55 && (
        <instancedMesh ref={glowMeshRef} args={[undefined, undefined, aboveFloors.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial transparent opacity={night ? 0.42 : 0.14} depthWrite={false} />
        </instancedMesh>
      )}

      {/* === LOWER TOWER: AUTHENTIC OCTAGONAL METLIFE / 200 PARK AVE (F01–F58) === */}
      {!hideOuterFacade && (
        <>
          <mesh geometry={metLifePodiumGeo} position={[0, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={metLifeTex} color={night ? '#6b7280' : '#c0c4ca'} roughness={0.6} metalness={0.25} />
          </mesh>
          <mesh position={[0, 18.2, 0]}>
            <boxGeometry args={[57.5, 1.2, 36.5]} />
            <meshStandardMaterial color="#273140" metalness={0.78} roughness={0.32} />
          </mesh>
          <mesh geometry={metLifeLowerGeo} position={[0, 18, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={metLifeTex} color={night ? '#64748b' : '#b8bcc2'} roughness={0.56} metalness={0.3} />
          </mesh>
          {/* Crisp 3D limestone vertical ribs */}
          {[-21, -10.5, 0, 10.5, 21].map((px) => (
            <React.Fragment key={px}>
              <mesh position={[px, getFloorY(32), 17.2]}>
                <boxGeometry args={[1.05, getFloorY(58) - 18, 0.72]} />
                <meshStandardMaterial color={night ? '#404a57' : '#a8aeb5'} roughness={0.58} metalness={0.25} />
              </mesh>
              <mesh position={[px, getFloorY(32), -17.2]}>
                <boxGeometry args={[1.05, getFloorY(58) - 18, 0.72]} />
                <meshStandardMaterial color={night ? '#404a57' : '#a8aeb5'} roughness={0.58} metalness={0.25} />
              </mesh>
            </React.Fragment>
          ))}
        </>
      )}

      {/* Subtle architectural cutaway wireframe outline when X-Ray / visiting inside floors */}
      {hideOuterFacade && (
        <mesh position={[0, getFloorY(29), 0]}>
          <boxGeometry args={[54, getFloorY(58), 34]} />
          <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={metLifeOpacity} />
        </mesh>
      )}

      {/* === MID-CROWN MECHANICAL COLLAR & ARC REACTOR NECK RING (F58–F62) === */}
      <group position={[-0.6, getFloorY(59), -0.4]}>
        {!hideOuterFacade && (
          <mesh>
            <boxGeometry args={[46, 8.2, 32]} />
            <meshStandardMaterial color="#182232" metalness={0.86} roughness={0.26} />
          </mesh>
        )}
        <mesh position={[0, 4.3, 0]}>
          <boxGeometry args={[46.8, 0.95, 32.8]} />
          <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.6 : 0.95} />
        </mesh>
      </group>

      {/* === UPPER STARK GLASS SUPERSTRUCTURE (F60–F93) — cleanly hidden during interior inspection! === */}
      {!hideOuterFacade && (
        <group position={[-1.0, 0, -0.5]}>
          <mesh position={[0, (getFloorY(60) + getFloorY(76)) / 2, 0]} castShadow>
            <boxGeometry args={[38.5, getFloorY(76) - getFloorY(60), 28.5]} />
            <meshPhysicalMaterial
              map={starkGlassTex}
              color={lockdown ? '#7f1d1d' : '#4a8ec2'}
              transparent
              opacity={upperGlassOpacity}
              roughness={0.08}
              metalness={0.82}
              reflectivity={0.95}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, (getFloorY(76) + getFloorY(82)) / 2, 0]} castShadow>
            <boxGeometry args={[33.5, getFloorY(82) - getFloorY(76), 26]} />
            <meshPhysicalMaterial
              map={starkGlassTex}
              color={lockdown ? '#7f1d1d' : '#5aa8e2'}
              transparent
              opacity={upperGlassOpacity}
              roughness={0.08}
              metalness={0.85}
              reflectivity={0.95}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[-1.2, (getFloorY(82) + TOWER_APEX_Y) / 2, -0.6]} castShadow>
            <boxGeometry args={[28, TOWER_APEX_Y - getFloorY(82), 22.5]} />
            <meshPhysicalMaterial
              map={starkGlassTex}
              color={lockdown ? '#7f1d1d' : '#65b4eb'}
              transparent
              opacity={upperGlassOpacity}
              roughness={0.08}
              metalness={0.86}
              reflectivity={0.95}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* === SCULPTED SWEEPING AVENGERS TOWER WING SHROUDS & CROWN HOOD === */}
      <group>
        {/* Left soaring curved titanium blade */}
        <mesh
          geometry={wingShroudGeo}
          position={[0, getFloorY(58), -0.6]}
          castShadow
        >
          <meshStandardMaterial
            color="#1b2638"
            metalness={0.88}
            roughness={0.24}
            transparent={hideOuterFacade}
            opacity={hideOuterFacade ? 0.25 : 1}
          />
        </mesh>
        {/* Glowing cyan energy strip tracing the sculpted left blade edge */}
        <mesh position={[-14.4, getFloorY(80) - 6, 13.1]} rotation={[0, 0, -0.02]}>
          <boxGeometry args={[0.45, 138, 0.48]} />
          <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.8 : 1.0} />
        </mesh>

        {/* Right angled exoskeleton brace */}
        <mesh position={[15.4, 268, 0.4]} rotation={[0, 0, 0.14]} castShadow>
          <boxGeometry args={[2.5, 114, 23]} />
          <meshStandardMaterial
            color="#1a2638"
            metalness={0.88}
            roughness={0.24}
            transparent={hideOuterFacade}
            opacity={hideOuterFacade ? 0.25 : 1}
          />
        </mesh>
        <mesh position={[14.0, 268, 11.8]} rotation={[0, 0, 0.14]}>
          <boxGeometry args={[0.4, 112, 0.46]} />
          <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.65 : 0.95} />
        </mesh>

        {/* Horizontal steel belt trusses framing the upper crown */}
        {[66, 72, 76, 82, 88].map((fl) => {
          const fp = getFloorFootprint(fl);
          return (
            <mesh key={fl} position={[fp.offsetX, getFloorY(fl), fp.offsetZ]}>
              <boxGeometry args={[fp.width + 0.65, 0.45, fp.depth + 0.65]} />
              <meshStandardMaterial color="#141e2e" metalness={0.9} roughness={0.28} />
            </mesh>
          );
        })}

        {/* Sculpted asymmetrical crown hood overhanging F93 */}
        <group position={[-1.0, TOWER_APEX_Y + 1, -0.8]}>
          <mesh geometry={crownHoodGeo} castShadow>
            <meshStandardMaterial color="#162131" metalness={0.9} roughness={0.22} />
          </mesh>
          {/* Twin antenna communication masts */}
          <mesh position={[-15, 27, -2]}>
            <cylinderGeometry args={[0.18, 0.44, 26, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
          </mesh>
          <mesh position={[-11.8, 22, 2.2]}>
            <cylinderGeometry args={[0.14, 0.34, 18, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
          </mesh>
        </group>

        {/* Vertical Arc Reactor energy spine on front crown */}
        <mesh position={[-1.0, 276, 12.6]}>
          <boxGeometry args={[0.48, 124, 0.42]} />
          <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.6 : 0.9} />
        </mesh>
      </group>

      {/* Apex aviation beacon */}
      <mesh ref={beaconRef} position={[-16.0, SPIRE_TOP_Y + 16, -2.8]}>
        <sphereGeometry args={[0.85, 16, 16]} />
        <meshStandardMaterial color="#ff4444" emissive="#ef4444" emissiveIntensity={2.0} />
      </mesh>

      {/* Giant crisp STARK letters or Avengers "A" emblem */}
      <SignageMount mode={signageMode} night={night} lockdown={lockdown} />

      {/* Highlight frame around currently selected active floor */}
      {(() => {
        const fp = getFloorFootprint(activeFloor);
        const y = getFloorY(activeFloor);
        return (
          <mesh position={[fp.offsetX, y + 0.08, fp.offsetZ]}>
            <boxGeometry args={[fp.width + 0.9, 0.16, fp.depth + 0.9]} />
            <meshBasicMaterial color={lockdown ? '#ef4444' : '#38bdf8'} wireframe transparent opacity={0.62} />
          </mesh>
        );
      })()}
    </group>
  );
};
