import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOR_MANIFEST } from '../data/floorManifest';
import {
  buildFloorPlanPoints,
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

/** Build a Three.js Shape in XY from XZ floorplan points (extrude along Z, rotate -PI/2 around X -> flat in XZ!). */
function makePlanShape(floorNum: number): THREE.Shape {
  const fp = getFloorFootprint(floorNum);
  const pts = buildFloorPlanPoints(fp, 28);
  const s = new THREE.Shape();
  pts.forEach(([x, z], i) => {
    // Rotate -PI/2 around X maps local +Y -> world -Z, so pass -z to keep world +Z facing front!
    if (i === 0) s.moveTo(x, -z);
    else s.lineTo(x, -z);
  });
  s.closePath();
  return s;
}

/** Extrude a crisp tier volume and normalize ExtrudeGeometry world-meter UVs so textures NEVER blur or moiré! */
function makeTierGeo(sampleFloor: number, height: number, tileMeters = 46): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(makePlanShape(sampleFloor), {
    depth: height,
    bevelEnabled: false,
    curveSegments: 32,
  });
  // Normalize UVs BEFORE rotating: 1 texture tile = `tileMeters × tileMeters` (10 crisp floors per vertical tile!)
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters);
  }
  uv.needsUpdate = true;
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

/** Iconic sweeping curved aerodynamic left-side wing blade rising asymmetrically above the MetLife roof! */
function makeSweptBladeGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // Spans F58 (y=0) up to spire tip (y=205)
  s.moveTo(-36, 0);
  s.lineTo(-24, 0);
  s.quadraticCurveTo(-21, 75, -24, 152);
  s.lineTo(-21, 194);
  s.lineTo(-29, 208); // razor top fin tip
  s.quadraticCurveTo(-39, 158, -38, 82);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 36,
    bevelEnabled: true,
    bevelSize: 0.7,
    bevelThickness: 0.7,
    bevelSegments: 2,
  });
  g.translate(0, 0, -18);
  return g;
}

/** Curved asymmetrical upper crown hood swooping right over F93 like the iconic Avengers Tower silhouette! */
function makeCrownHoodGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-29, 0);
  s.lineTo(22, -19);
  s.lineTo(22, -8);
  s.quadraticCurveTo(3, 12, -29, 24);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 30,
    bevelEnabled: true,
    bevelSize: 0.6,
    bevelThickness: 0.6,
    bevelSegments: 2,
  });
  g.translate(0, 0, -15);
  return g;
}

/** Huge crisp glowing 3D STARK letters mounted along the sweeping half-oval upper crown! */
const StarkLetters3D: React.FC<{ color: string; night: boolean }> = ({ color, night }) => {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: new THREE.Color(color),
        emissiveIntensity: night ? 1.5 : 0.9,
        roughness: 0.14,
        metalness: 0.2,
      }),
    [color, night],
  );
  useEffect(() => () => mat.dispose(), [mat]);

  const stroke = 1.05;
  const h = 7.2;
  const w = 4.6;
  const d = 1.0;
  const bar = (x: number, y: number, bw: number, bh: number, rotZ = 0, key?: string) => (
    <mesh key={key} position={[x, y, 0]} rotation={[0, 0, rotZ]} material={mat}>
      <boxGeometry args={[bw, bh, d]} />
    </mesh>
  );

  return (
    <group>
      <mesh position={[0, 0, -0.58]}>
        <boxGeometry args={[34.0, 1.35, 0.72]} />
        <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.26} />
      </mesh>
      <group position={[-12.8, 0, 0]}>
        {bar(0, h / 2 - stroke / 2, w, stroke, 0, 's1')}
        {bar(0, 0, w, stroke, 0, 's2')}
        {bar(0, -h / 2 + stroke / 2, w, stroke, 0, 's3')}
        {bar(-w / 2 + stroke / 2, h / 4, stroke, h / 2, 0, 's4')}
        {bar(w / 2 - stroke / 2, -h / 4, stroke, h / 2, 0, 's5')}
      </group>
      <group position={[-6.4, 0, 0]}>
        {bar(0, h / 2 - stroke / 2, w + 0.45, stroke, 0, 't1')}
        {bar(0, 0, stroke, h, 0, 't2')}
      </group>
      <group position={[0, 0, 0]}>
        {bar(-1.18, -0.06, stroke, h * 1.04, -0.27, 'a1')}
        {bar(1.18, -0.06, stroke, h * 1.04, 0.27, 'a2')}
        {bar(0, -0.7, w * 0.72, stroke * 0.9, 0, 'a3')}
      </group>
      <group position={[6.4, 0, 0]}>
        {bar(-w / 2 + stroke / 2, 0, stroke, h, 0, 'r1')}
        {bar(0, h / 2 - stroke / 2, w, stroke, 0, 'r2')}
        {bar(0, 0.24, w, stroke, 0, 'r3')}
        {bar(w / 2 - stroke / 2, h / 4 + 0.14, stroke, h / 2, 0, 'r4')}
        {bar(0.82, -1.7, stroke, h * 0.58, 0.52, 'r5')}
      </group>
      <group position={[12.8, 0, 0]}>
        {bar(-w / 2 + stroke / 2, 0, stroke, h, 0, 'k1')}
        {bar(0.56, 1.56, stroke, h * 0.65, -0.68, 'k2')}
        {bar(0.7, -1.56, stroke, h * 0.68, 0.62, 'k3')}
      </group>
    </group>
  );
};

/** Massive sculpted Avengers circular "A" emblem crowning the half-oval front arc! */
const AvengersEmblem3D: React.FC<{ color: string; night: boolean }> = ({ color, night }) => (
  <group scale={2.1}>
    <mesh>
      <torusGeometry args={[4.4, 0.62, 16, 60]} />
      <meshStandardMaterial color="#dce4ee" metalness={0.92} roughness={0.18} />
    </mesh>
    <mesh position={[0, 0, 0.25]}>
      <torusGeometry args={[3.72, 0.2, 10, 60]} />
      <meshStandardMaterial color="#e0faff" emissive={color} emissiveIntensity={night ? 1.65 : 1.0} />
    </mesh>
    <mesh position={[-1.4, -0.4, 0.36]} rotation={[0, 0, -0.34]}>
      <boxGeometry args={[1.12, 10.2, 0.72]} />
      <meshStandardMaterial color="#f8fafc" metalness={0.85} roughness={0.2} emissive={color} emissiveIntensity={night ? 0.45 : 0.18} />
    </mesh>
    <mesh position={[1.5, 0.22, 0.36]}>
      <boxGeometry args={[1.12, 7.8, 0.72]} />
      <meshStandardMaterial color="#f8fafc" metalness={0.85} roughness={0.2} emissive={color} emissiveIntensity={night ? 0.45 : 0.18} />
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
  const fp86 = getFloorFootprint(86);
  // Mount prominently flush against the sweeping half-oval front apex!
  return (
    <group position={[fp86.offsetX, getFloorY(86) + 4.0, fp86.offsetZ + fp86.depth / 2 + 1.1]}>
      {mode === 'STARK' ? (
        <StarkLetters3D color={color} night={night} />
      ) : (
        <AvengersEmblem3D color={color} night={night} />
      )}
    </group>
  );
};

/**
 * AUTHENTIC HALF-OVAL STARK TOWER / AVENGERS TOWER (472 m SOARING REALISTIC SCALE!)
 * - Elongated MetLife 200 Park Ave chamfered-oval base (`86×52 m`, F01–F58)
 * - Sweeping HALF-OVAL / D-shaped crescent glass superstructure (`72×45 → 38×28 m`, F59–F93)
 * - 93 real half-oval floor slabs (strictly below `y = fy + 0.00` so ZERO floor burial!)
 * - Solid crisp exterior when orbiting; clean open wireframe cutaway when visiting any floor!
 */
export const ExteriorShell: React.FC<ExteriorShellProps> = ({ timeOfDay }) => {
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const signageMode = useTowerStore((s) => s.signageMode);
  const lockdown = useTowerStore((s) => s.lockdown);
  const ridingLift = useTowerStore((s) => s.ridingLift);
  const setActiveFloor = useTowerStore((s) => s.setActiveFloor);

  const night = timeOfDay === 'night';
  const beaconRef = useRef<THREE.Mesh>(null);
  const metLifeTex = useMemo(() => getMetLifeFacadeTexture(night), [night]);
  const starkGlassTex = useMemo(() => getStarkGlassTexture(night), [night]);

  // Crisp extruded tier volumes matching the EXACT MetLife oval base + Half-Oval Stark crescent!
  const podiumGeo = useMemo(() => makeTierGeo(1, getFloorY(6)), []);
  const metLifeShaftGeo = useMemo(() => makeTierGeo(10, getFloorY(59) - getFloorY(6)), []);
  const rdHalfOvalGeo = useMemo(() => makeTierGeo(66, getFloorY(76) - getFloorY(59)), []);
  const execHalfOvalGeo = useMemo(() => makeTierGeo(78, getFloorY(82) - getFloorY(76)), []);
  const upperHalfOvalGeo = useMemo(() => makeTierGeo(86, TOWER_APEX_Y - getFloorY(82)), []);
  const slabOvalGeo = useMemo(() => makeTierGeo(10, 0.34), []);
  const slabCrescentGeo = useMemo(() => makeTierGeo(80, 0.34), []);
  const bladeGeo = useMemo(() => makeSweptBladeGeo(), []);
  const hoodGeo = useMemo(() => makeCrownHoodGeo(), []);

  useEffect(() => {
    return () => {
      [
        podiumGeo,
        metLifeShaftGeo,
        rdHalfOvalGeo,
        execHalfOvalGeo,
        upperHalfOvalGeo,
        slabOvalGeo,
        slabCrescentGeo,
        bladeGeo,
        hoodGeo,
      ].forEach((g) => g.dispose());
    };
  }, [podiumGeo, metLifeShaftGeo, rdHalfOvalGeo, execHalfOvalGeo, upperHalfOvalGeo, slabOvalGeo, slabCrescentGeo, bladeGeo, hoodGeo]);

  useFrame(({ clock }) => {
    if (beaconRef.current) {
      const p = 0.5 + Math.sin(clock.elapsedTime * 3.0) * 0.5;
      (beaconRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = p * 2.4;
    }
  });

  const trimColor = lockdown ? '#ef4444' : '#38bdf8';
  // Hide outer opaque/glass shell cleanly whenever exploring inside a floor OR riding inside a lift!
  const openCutaway = cutawayAmount > 0.38 || Boolean(ridingLift);
  const aboveFloors = useMemo(() => FLOOR_MANIFEST.filter((f) => f.floor >= 1), []);

  // Build horizontal crisp ring bands every floor for the sweeping exterior look (no blurry textures!)
  const bandFloors = useMemo(
    () => [6, 14, 22, 30, 38, 46, 54, 59, 64, 68, 72, 76, 80, 82, 86, 90, 93],
    [],
  );

  return (
    <group name="stark-tower-exterior">
      {/* === 93 REAL SHAPED FLOOR SLABS (strictly top = fy + 0.00 -> zero burial!) === */}
      {aboveFloors.map((f) => {
        const fp = getFloorFootprint(f.floor);
        const y = getFloorY(f.floor);
        const isOval = fp.shape === 'metlife_oval';
        // Skip detailed slabs when far zoomed out inside solid shell, except key bands + near active!
        if (!openCutaway && f.floor % 2 !== 0 && f.floor !== activeFloor && f.floor < 78) return null;
        const scaleX = fp.width / (isOval ? 82 : 56);
        const scaleZ = fp.depth / (isOval ? 48 : 38);
        return (
          <mesh
            key={f.floor}
            geometry={isOval ? slabOvalGeo : slabCrescentGeo}
            position={[fp.offsetX, y - 0.34, fp.offsetZ]}
            scale={[scaleX, 1, scaleZ]}
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              setActiveFloor(f.floor, true);
            }}
          >
            <meshStandardMaterial
              color={f.floor === activeFloor ? '#0e3c60' : '#1f2c3d'}
              metalness={0.68}
              roughness={0.4}
            />
          </mesh>
        );
      })}

      {/* === SOLID EXTERIOR SHELL (MetLife Elongated Oval Base + Half-Oval Crescent Upper!) === */}
      {!openCutaway && (
        <>
          {/* Elongated MetLife Base Podium (F01–F05) */}
          <mesh geometry={podiumGeo} position={[0, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={metLifeTex} color={night ? '#6b7280' : '#c6cad0'} roughness={0.58} metalness={0.22} />
          </mesh>
          {/* Elongated MetLife Octagonal-Oval Shaft (F06–F58) */}
          <mesh geometry={metLifeShaftGeo} position={[0, getFloorY(6), 0]} castShadow receiveShadow>
            <meshStandardMaterial map={metLifeTex} color={night ? '#64748b' : '#b8bdc4'} roughness={0.56} metalness={0.28} />
          </mesh>

          {/* Crisp vertical limestone structural piers along front & rear MetLife faces */}
          {[-30, -20, -10, 0, 10, 20, 30].map((px) => (
            <React.Fragment key={px}>
              <mesh position={[px, getFloorY(32), 24.3]}>
                <boxGeometry args={[1.45, getFloorY(59) - getFloorY(6), 1.0]} />
                <meshStandardMaterial color={night ? '#3b4553' : '#acb2b8'} roughness={0.58} />
              </mesh>
              <mesh position={[px, getFloorY(32), -24.3]}>
                <boxGeometry args={[1.45, getFloorY(59) - getFloorY(6), 1.0]} />
                <meshStandardMaterial color={night ? '#3b4553' : '#acb2b8'} roughness={0.58} />
              </mesh>
            </React.Fragment>
          ))}

          {/* UPPER SWEEPING HALF-OVAL CRESCENT GLASS SUPERSTRUCTURE (F59–F93) */}
          <mesh geometry={rdHalfOvalGeo} position={[-0.5, getFloorY(59), -0.5]} castShadow>
            <meshStandardMaterial
              map={starkGlassTex}
              color={lockdown ? '#7f1d1d' : '#5aa6dc'}
              roughness={0.22}
              metalness={0.48}
            />
          </mesh>
          <mesh geometry={execHalfOvalGeo} position={[-1.2, getFloorY(76), -0.6]} castShadow>
            <meshStandardMaterial
              map={starkGlassTex}
              color={lockdown ? '#7f1d1d' : '#6cb6ea'}
              roughness={0.2}
              metalness={0.5}
            />
          </mesh>
          <mesh geometry={upperHalfOvalGeo} position={[-2.6, getFloorY(82), -1.4]} castShadow>
            <meshStandardMaterial
              map={starkGlassTex}
              color={lockdown ? '#7f1d1d' : '#7ac2f2'}
              roughness={0.2}
              metalness={0.52}
            />
          </mesh>
        </>
      )}

      {/* === ICONIC ARCHITECTURAL BANDS, COLLAR & CURVED WING SHROUD === */}
      {/* Mid-crown glowing cyan Arc Reactor collar wrapping F58/F59 transition */}
      <group position={[-0.4, getFloorY(59), -0.4]}>
        <mesh>
          <boxGeometry args={[76, 4.8, 46]} />
          <meshStandardMaterial
            color="#152030"
            metalness={0.88}
            roughness={0.26}
            transparent={openCutaway}
            opacity={openCutaway ? 0.16 : 1}
          />
        </mesh>
        <mesh position={[0, 2.7, 23.2]}>
          <boxGeometry args={[74, 1.1, 0.8]} />
          <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.8 : 1.0} />
        </mesh>
      </group>

      {/* Crisp structural perimeter accent rings marking major zones */}
      {bandFloors.map((fl) => {
        const fp = getFloorFootprint(fl);
        const y = getFloorY(fl);
        if (openCutaway && Math.abs(fl - activeFloor) > 12) return null;
        return (
          <mesh key={fl} position={[fp.offsetX, y, fp.offsetZ + fp.depth / 2 + 0.15]}>
            <boxGeometry args={[fp.width * (fp.shape === 'half_oval' ? 0.65 : 0.72), 0.55, 0.5]} />
            <meshStandardMaterial
              color={fl === 59 || fl === 80 || fl === 93 ? trimColor : '#16202e'}
              emissive={fl === 59 || fl === 80 || fl === 93 ? trimColor : '#000000'}
              emissiveIntensity={fl === 59 || fl === 80 || fl === 93 ? 1.15 : 0}
              metalness={0.85}
              roughness={0.28}
            />
          </mesh>
        );
      })}

      {/* Sculpted curved left aerodynamic blade wing */}
      <mesh
        geometry={bladeGeo}
        position={[0, getFloorY(58), -1.0]}
        castShadow={!openCutaway}
      >
        <meshStandardMaterial
          color="#1a2638"
          metalness={0.88}
          roughness={0.24}
          transparent={openCutaway}
          opacity={openCutaway ? 0.18 : 1}
        />
      </mesh>
      {/* Glowing vertical cyan spine tracing curved blade front edge */}
      <mesh position={[-22.5, getFloorY(78), 16.8]} rotation={[0, 0, -0.02]}>
        <boxGeometry args={[0.7, 178, 0.7]} />
        <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.7 : 0.95} />
      </mesh>

      {/* Right-flank sweeping curved titanium brace framing F59–F82 */}
      <mesh position={[28.5, getFloorY(71), -1.0]} rotation={[0, 0, 0.14]} castShadow={!openCutaway}>
        <boxGeometry args={[4.2, 134, 34]} />
        <meshStandardMaterial
          color="#182334"
          metalness={0.88}
          roughness={0.24}
          transparent={openCutaway}
          opacity={openCutaway ? 0.18 : 1}
        />
      </mesh>

      {/* Iconic curved asymmetrical crown hood arching over F93 */}
      <group position={[-2.6, TOWER_APEX_Y + 2, -1.5]}>
        <mesh geometry={hoodGeo} castShadow={!openCutaway}>
          <meshStandardMaterial
            color="#152030"
            metalness={0.9}
            roughness={0.22}
            transparent={openCutaway}
            opacity={openCutaway ? 0.25 : 1}
          />
        </mesh>
        {/* Twin tall spire antenna masts */}
        <mesh position={[-23, 32, -2]}>
          <cylinderGeometry args={[0.25, 0.65, 36, 10]} />
          <meshStandardMaterial color="#d1d9e4" metalness={0.92} roughness={0.2} />
        </mesh>
        <mesh position={[-18.5, 25, 3]}>
          <cylinderGeometry args={[0.18, 0.45, 24, 10]} />
          <meshStandardMaterial color="#d1d9e4" metalness={0.92} roughness={0.2} />
        </mesh>
      </group>

      {/* Apex aviation strobe beacon */}
      <mesh ref={beaconRef} position={[-25.6, SPIRE_TOP_Y + 12, -3.5]}>
        <sphereGeometry args={[1.2, 16, 16]} />
        <meshStandardMaterial color="#ff4444" emissive="#ef4444" emissiveIntensity={2.0} />
      </mesh>

      {/* Giant crisp STARK letters or Avengers "A" emblem crowning the half-oval front arc */}
      <SignageMount mode={signageMode} night={night} lockdown={lockdown} />
    </group>
  );
};
