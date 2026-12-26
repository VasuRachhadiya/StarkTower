import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANDING_PAD } from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';

interface Props {
  night: boolean;
}

/**
 * Floor 80 Cantilevered Landing Pad, animated Armor-Removal Walkway,
 * aviation guide lights, recessed hangar bay doors, and sleek parked/hovering Quinjet.
 */
export const LandingPadAndQuinjet: React.FC<Props> = ({ night }) => {
  const quinjetHovering = useTowerStore((s) => s.quinjetHovering);
  const toggleQuinjetHover = useTowerStore((s) => s.toggleQuinjetHover);
  const lockdown = useTowerStore((s) => s.lockdown);

  const jetRef = useRef<THREE.Group>(null);
  const gantryLeftRef = useRef<THREE.Mesh>(null);
  const gantryRightRef = useRef<THREE.Mesh>(null);
  const beaconGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (jetRef.current) {
      const targetY = quinjetHovering ? 6.5 + Math.sin(t * 2.2) * 0.75 : 0.45;
      jetRef.current.position.y = THREE.MathUtils.lerp(jetRef.current.position.y, targetY, 0.06);
      jetRef.current.rotation.z = quinjetHovering ? Math.sin(t * 1.4) * 0.04 : 0;
      jetRef.current.rotation.x = quinjetHovering ? Math.cos(t * 1.1) * 0.025 : 0;
    }
    // Animated Exo-Suit Gantry Walkway plates sliding rhythmically open/closed
    const slide = quinjetHovering ? 0.85 : 0.15 + (Math.sin(t * 0.8) * 0.5 + 0.5) * 0.35;
    if (gantryLeftRef.current) gantryLeftRef.current.position.x = -1.6 - slide;
    if (gantryRightRef.current) gantryRightRef.current.position.x = 1.6 + slide;

    if (beaconGroupRef.current) {
      beaconGroupRef.current.children.forEach((child, idx) => {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        const wave = Math.sin(t * 4.5 - idx * 0.8) * 0.5 + 0.5;
        m.emissiveIntensity = (night ? 2.5 : 1.4) * (0.4 + wave * 0.8);
      });
    }
  });

  const trimColor = lockdown ? '#ef4444' : '#38bdf8';

  return (
    <group position={[LANDING_PAD.centerX, LANDING_PAD.y, LANDING_PAD.centerZ]} name="landing-pad-quinjet">
      {/* Main cantilevered steel deck */}
      <mesh position={[0, -LANDING_PAD.deckThickness / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[LANDING_PAD.width, LANDING_PAD.deckThickness, LANDING_PAD.depth]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.34} />
      </mesh>
      {/* Chamfered outer skirt & cyan perimeter edge glow */}
      <mesh position={[0, -0.1, LANDING_PAD.depth / 2 + 0.12]}>
        <boxGeometry args={[LANDING_PAD.width + 0.3, 0.32, 0.28]} />
        <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 2.4 : 1.2} toneMapped={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <React.Fragment key={side}>
          <mesh position={[side * (LANDING_PAD.width / 2 + 0.12), -0.1, 0]}>
            <boxGeometry args={[0.28, 0.32, LANDING_PAD.depth + 0.3]} />
            <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 2.4 : 1.2} toneMapped={false} />
          </mesh>
          {/* Massive diagonal cantilever support trusses anchoring deck into F78–F79 */}
          <mesh position={[side * 6.8, -3.9, -4.6]} rotation={[-0.36, 0, 0]}>
            <boxGeometry args={[1.25, 1.5, 22]} />
            <meshStandardMaterial color="#111827" metalness={0.9} roughness={0.28} />
          </mesh>
          <mesh position={[side * 6.8, -3.2, -3.8]} rotation={[-0.36, 0, 0]}>
            <boxGeometry args={[0.3, 0.35, 21.5]} />
            <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={1.2} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Glowing Horizon landing ring */}
      <mesh position={[0, 0.04, 3.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.4, 5.95, 48]} />
        <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 2.2 : 1.1} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.03, 3.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.8, 6.95, 48]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.45} />
      </mesh>

      {/* Perimeter aviation guide beacons */}
      <group ref={beaconGroupRef}>
        {[-8.8, -4.4, 0, 4.4, 8.8].map((bx, idx) => (
          <mesh key={`b-${idx}`} position={[bx, 0.25, LANDING_PAD.depth / 2 - 0.5]}>
            <sphereGeometry args={[0.22, 10, 10]} />
            <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={2.0} toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* Automated Exo-Suit Gantry Walkway leading from F80 glass doors onto pad */}
      <group position={[0, 0.05, -7.8]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[3.6, 0.1, 8.8]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh ref={gantryLeftRef} position={[-1.75, 0.45, 0]}>
          <boxGeometry args={[0.42, 0.85, 7.6]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh ref={gantryRightRef} position={[1.75, 0.45, 0]}>
          <boxGeometry args={[0.42, 0.85, 7.6]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* Guide lights */}
        {[-2.8, -1.2, 0.4, 2.0].map((lz) => (
          <React.Fragment key={lz}>
            <mesh position={[-1.35, 0.08, lz]}>
              <boxGeometry args={[0.16, 0.08, 0.65]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2.0} toneMapped={false} />
            </mesh>
            <mesh position={[1.35, 0.08, lz]}>
              <boxGeometry args={[0.16, 0.08, 0.65]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2.0} toneMapped={false} />
            </mesh>
          </React.Fragment>
        ))}
      </group>

      {/* Sleek Detailed VTOL Interceptor (click to toggle hover mode!) */}
      <group
        ref={jetRef}
        position={[0, 0.45, 3.2]}
        rotation={[0, 0.18, 0]}
        onClick={(e) => {
          e.stopPropagation();
          toggleQuinjetHover();
        }}
      >
        {/* Fuselage */}
        <mesh position={[0, 1.1, 0]} castShadow>
          <boxGeometry args={[2.9, 1.5, 9.6]} />
          <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.32} />
        </mesh>
        {/* Tapered nose */}
        <mesh position={[0, 0.95, 5.9]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[2.1, 1.05, 3.4]} />
          <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.32} />
        </mesh>
        {/* Stealth armored canopy */}
        <mesh position={[0, 1.85, 3.8]} rotation={[0.28, 0, 0]}>
          <boxGeometry args={[1.7, 0.72, 2.9]} />
          <meshPhysicalMaterial color="#0b2e4d" metalness={0.95} roughness={0.06} />
        </mesh>
        {/* Swept wings + nacelles + glowing blue VTOL thrusters */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 4.3, 1.32, -0.5]} rotation={[0, side * -0.22, side * -0.06]} castShadow>
              <boxGeometry args={[6.2, 0.3, 3.1]} />
              <meshStandardMaterial color="#17202e" metalness={0.82} roughness={0.34} />
            </mesh>
            {/* Engine nacelle */}
            <mesh position={[side * 2.45, 1.25, -2.0]} castShadow>
              <boxGeometry args={[1.55, 1.05, 4.4]} />
              <meshStandardMaterial color="#111827" metalness={0.85} roughness={0.28} />
            </mesh>
            {/* Rear jet exhaust */}
            <mesh position={[side * 2.45, 1.25, -4.25]}>
              <boxGeometry args={[1.05, 0.65, 0.2]} />
              <meshStandardMaterial
                color="#7dd3fc"
                emissive="#38bdf8"
                emissiveIntensity={quinjetHovering ? 4.0 : 1.4}
                toneMapped={false}
              />
            </mesh>
            {/* Downward VTOL turbine ring */}
            <mesh position={[side * 4.2, 1.12, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.85, 0.85, 0.14, 18]} />
              <meshStandardMaterial
                color="#bae6fd"
                emissive="#38bdf8"
                emissiveIntensity={quinjetHovering ? 4.2 : 0.8}
                toneMapped={false}
              />
            </mesh>
            {/* Cantilevered tail fin */}
            <mesh position={[side * 1.35, 2.5, -3.9]} rotation={[0.18, 0, side * -0.24]} castShadow>
              <boxGeometry args={[0.28, 2.2, 2.3]} />
              <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.32} />
            </mesh>
            {/* Landing skid */}
            <mesh position={[side * 1.5, 0.15, 0]}>
              <boxGeometry args={[0.35, 0.5, 4.6]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
