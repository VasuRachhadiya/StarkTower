import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANDING_PAD } from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';

interface Props {
  night: boolean;
}

/**
 * Movie-accurate Floor 80 Cantilevered Landing Pad, recessed sliding Hangar Bay Doors,
 * animated Armor-Removal Walkway Gantry, aviation guide beacons, and detailed Quinjet.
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
      const targetY = quinjetHovering ? 7.2 + Math.sin(t * 2.2) * 0.8 : 0.4;
      jetRef.current.position.y = THREE.MathUtils.lerp(jetRef.current.position.y, targetY, 0.06);
      jetRef.current.rotation.z = quinjetHovering ? Math.sin(t * 1.4) * 0.04 : 0;
      jetRef.current.rotation.x = quinjetHovering ? Math.cos(t * 1.1) * 0.025 : 0;
    }
    const slide = quinjetHovering ? 0.9 : 0.12 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 0.35;
    if (gantryLeftRef.current) gantryLeftRef.current.position.x = -1.75 - slide;
    if (gantryRightRef.current) gantryRightRef.current.position.x = 1.75 + slide;

    if (beaconGroupRef.current) {
      beaconGroupRef.current.children.forEach((child, idx) => {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        const wave = Math.sin(t * 4.5 - idx * 0.8) * 0.5 + 0.5;
        m.emissiveIntensity = (night ? 1.9 : 1.0) * (0.4 + wave * 0.7);
      });
    }
  });

  const trimColor = lockdown ? '#ef4444' : '#38bdf8';

  return (
    <group position={[LANDING_PAD.centerX, LANDING_PAD.y, LANDING_PAD.centerZ]} name="landing-pad-quinjet">
      {/* Main cantilevered deck with dark titanium non-slip surface */}
      <mesh position={[0, -LANDING_PAD.deckThickness / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[LANDING_PAD.width, LANDING_PAD.deckThickness, LANDING_PAD.depth]} />
        <meshStandardMaterial color="#1f2a38" metalness={0.82} roughness={0.36} />
      </mesh>
      {/* Angled side aero cowling skirts */}
      {[-1, 1].map((side) => (
        <React.Fragment key={side}>
          <mesh position={[side * (LANDING_PAD.width / 2 + 0.45), -0.3, -1.0]} rotation={[0, 0, side * -0.45]}>
            <boxGeometry args={[1.1, 0.5, LANDING_PAD.depth - 2]} />
            <meshStandardMaterial color="#141e2e" metalness={0.88} roughness={0.28} />
          </mesh>
          <mesh position={[side * (LANDING_PAD.width / 2 + 0.12), -0.05, 0]}>
            <boxGeometry args={[0.26, 0.28, LANDING_PAD.depth + 0.2]} />
            <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.65 : 0.9} />
          </mesh>
          {/* Massive diagonal cantilever support trusses anchoring cleanly into F77–F79 */}
          <mesh position={[side * 6.8, -3.9, -4.6]} rotation={[-0.36, 0, 0]}>
            <boxGeometry args={[1.35, 1.6, 22]} />
            <meshStandardMaterial color="#111827" metalness={0.9} roughness={0.26} />
          </mesh>
          <mesh position={[side * 6.8, -3.1, -3.7]} rotation={[-0.36, 0, 0]}>
            <boxGeometry args={[0.3, 0.34, 21.5]} />
            <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={0.9} />
          </mesh>
        </React.Fragment>
      ))}
      <mesh position={[0, -0.05, LANDING_PAD.depth / 2 + 0.1]}>
        <boxGeometry args={[LANDING_PAD.width + 0.28, 0.3, 0.26]} />
        <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.65 : 0.9} />
      </mesh>

      {/* Recessed glowing hangar bay portal framing F80 sliding doors */}
      <mesh position={[0, 1.9, -11.6]}>
        <boxGeometry args={[11.2, 3.8, 0.8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.88} roughness={0.28} />
      </mesh>
      <mesh position={[0, 3.7, -11.15]}>
        <boxGeometry args={[10.4, 0.22, 0.2]} />
        <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={1.2} />
      </mesh>

      {/* Crisp Helipad landing rings */}
      <mesh position={[0, 0.04, 3.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.4, 5.95, 48]} />
        <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.5 : 0.8} />
      </mesh>
      <mesh position={[0, 0.03, 3.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.9, 7.08, 48]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.48} />
      </mesh>

      {/* Perimeter aviation guide beacons */}
      <group ref={beaconGroupRef}>
        {[-8.8, -4.4, 0, 4.4, 8.8].map((bx, idx) => (
          <mesh key={idx} position={[bx, 0.22, LANDING_PAD.depth / 2 - 0.5]}>
            <sphereGeometry args={[0.2, 10, 10]} />
            <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={1.4} />
          </mesh>
        ))}
      </group>

      {/* Automated Iron Man Armor-Removal Walkway Gantry */}
      <group position={[0, 0.06, -7.2]}>
        <mesh>
          <boxGeometry args={[3.7, 0.1, 8.4]} />
          <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh ref={gantryLeftRef} position={[-1.75, 0.48, 0]}>
          <boxGeometry args={[0.45, 0.9, 7.6]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.24} />
        </mesh>
        <mesh ref={gantryRightRef} position={[1.75, 0.48, 0]}>
          <boxGeometry args={[0.45, 0.9, 7.6]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.24} />
        </mesh>
      </group>

      {/* Detailed Stealth Quinjet (click to toggle hover!) */}
      <group
        ref={jetRef}
        position={[0, 0.4, 3.4]}
        rotation={[0, 0.14, 0]}
        onClick={(e) => {
          e.stopPropagation();
          toggleQuinjetHover();
        }}
      >
        <mesh position={[0, 1.12, 0]} castShadow>
          <boxGeometry args={[2.9, 1.48, 9.8]} />
          <meshStandardMaterial color="#1f2937" metalness={0.82} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.94, 6.0]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[2.0, 1.0, 3.6]} />
          <meshStandardMaterial color="#1f2937" metalness={0.82} roughness={0.32} />
        </mesh>
        {/* Armored cockpit glazing */}
        <mesh position={[0, 1.88, 3.9]} rotation={[0.28, 0, 0]}>
          <boxGeometry args={[1.68, 0.72, 3.0]} />
          <meshPhysicalMaterial color="#0b3154" metalness={0.95} roughness={0.05} />
        </mesh>
        {/* Stealth delta wings + twin nacelles + ducted VTOL fans + nav lights */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 4.4, 1.32, -0.5]} rotation={[0, side * -0.24, side * -0.05]} castShadow>
              <boxGeometry args={[6.4, 0.28, 3.3]} />
              <meshStandardMaterial color="#161f2d" metalness={0.84} roughness={0.32} />
            </mesh>
            {/* Wingtip navigation strobe */}
            <mesh position={[side * 7.5, 1.18, -1.2]}>
              <sphereGeometry args={[0.16, 8, 8]} />
              <meshStandardMaterial color={side < 0 ? '#ef4444' : '#22c55e'} emissive={side < 0 ? '#ef4444' : '#22c55e'} emissiveIntensity={1.6} />
            </mesh>
            <mesh position={[side * 2.5, 1.25, -2.0]} castShadow>
              <boxGeometry args={[1.6, 1.08, 4.5]} />
              <meshStandardMaterial color="#111827" metalness={0.86} roughness={0.28} />
            </mesh>
            <mesh position={[side * 2.5, 1.25, -4.3]}>
              <boxGeometry args={[1.08, 0.65, 0.18]} />
              <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={quinjetHovering ? 2.4 : 0.9} />
            </mesh>
            <mesh position={[side * 4.3, 1.12, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.92, 0.92, 0.14, 18]} />
              <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={quinjetHovering ? 2.5 : 0.6} />
            </mesh>
            <mesh position={[side * 1.4, 2.5, -4.0]} rotation={[0.18, 0, side * -0.26]} castShadow>
              <boxGeometry args={[0.26, 2.3, 2.3]} />
              <meshStandardMaterial color="#1f2937" metalness={0.82} roughness={0.32} />
            </mesh>
            <mesh position={[side * 1.5, 0.15, 0]}>
              <boxGeometry args={[0.36, 0.5, 4.6]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.48} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
