import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANDING_PAD } from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';

interface Props {
  night: boolean;
}

/** Curved Half-Oval Cantilevered Quinjet Landing Pad matching the new huge 56×38 m F80 crescent! */
function makePadDeckGeo(): THREE.ExtrudeGeometry {
  const hw = LANDING_PAD.width / 2;
  const hd = LANDING_PAD.depth / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, hd);
  s.lineTo(hw, hd);
  s.lineTo(hw, 0);
  // Sweeping curved half-oval outer apron facing Manhattan!
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI;
    s.lineTo(Math.cos(a) * hw, -Math.sin(a) * hd);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: LANDING_PAD.deckThickness, bevelEnabled: false, curveSegments: 24 });
  g.rotateX(-Math.PI / 2);
  return g;
}

export const LandingPadAndQuinjet: React.FC<Props> = ({ night }) => {
  const quinjetHovering = useTowerStore((s) => s.quinjetHovering);
  const toggleQuinjetHover = useTowerStore((s) => s.toggleQuinjetHover);
  const lockdown = useTowerStore((s) => s.lockdown);

  const jetRef = useRef<THREE.Group>(null);
  const gantryLeftRef = useRef<THREE.Mesh>(null);
  const gantryRightRef = useRef<THREE.Mesh>(null);
  const padGeo = useMemo(() => makePadDeckGeo(), []);

  useEffect(() => () => padGeo.dispose(), [padGeo]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (jetRef.current) {
      const targetY = quinjetHovering ? 9.5 + Math.sin(t * 2.2) * 0.9 : 0.45;
      jetRef.current.position.y = THREE.MathUtils.lerp(jetRef.current.position.y, targetY, 0.06);
      jetRef.current.rotation.z = quinjetHovering ? Math.sin(t * 1.4) * 0.04 : 0;
    }
    const slide = quinjetHovering ? 1.1 : 0.14 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 0.4;
    if (gantryLeftRef.current) gantryLeftRef.current.position.x = -2.2 - slide;
    if (gantryRightRef.current) gantryRightRef.current.position.x = 2.2 + slide;
  });

  const trimColor = lockdown ? '#ef4444' : '#38bdf8';

  return (
    <group position={[LANDING_PAD.centerX, LANDING_PAD.y, LANDING_PAD.centerZ]} name="landing-pad-quinjet">
      {/* Curved Half-Oval Cantilevered Deck */}
      <mesh geometry={padGeo} position={[0, -LANDING_PAD.deckThickness, 0]} receiveShadow castShadow>
        <meshStandardMaterial color="#1f2a38" metalness={0.82} roughness={0.36} />
      </mesh>
      {/* Heavy diagonal cantilever struts anchoring deck solidly into F76–F79 */}
      {[-9.5, 9.5].map((sx) => (
        <mesh key={sx} position={[sx, -5.2, -5.8]} rotation={[-0.38, 0, 0]}>
          <boxGeometry args={[1.8, 2.2, 27]} />
          <meshStandardMaterial color="#111827" metalness={0.9} roughness={0.28} />
        </mesh>
      ))}
      {/* Glowing perimeter edge ring */}
      <mesh position={[0, 0.05, 1.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[7.8, 8.5, 48]} />
        <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={night ? 1.6 : 0.9} />
      </mesh>
      {/* Recessed glowing hangar bay portal */}
      <mesh position={[0, 2.4, -13.5]}>
        <boxGeometry args={[16, 4.8, 1.0]} />
        <meshStandardMaterial color="#0f172a" metalness={0.88} roughness={0.28} />
      </mesh>
      {/* Automated Armor-Removal Walkway Gantry */}
      <group position={[0, 0.06, -8.2]}>
        <mesh>
          <boxGeometry args={[4.6, 0.14, 10.5]} />
          <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh ref={gantryLeftRef} position={[-2.2, 0.6, 0]}>
          <boxGeometry args={[0.55, 1.1, 9.2]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.24} />
        </mesh>
        <mesh ref={gantryRightRef} position={[2.2, 0.6, 0]}>
          <boxGeometry args={[0.55, 1.1, 9.2]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.24} />
        </mesh>
      </group>
      {/* Scaled-up Detailed Stealth Quinjet */}
      <group
        ref={jetRef}
        position={[0, 0.45, 2.6]}
        scale={1.32}
        rotation={[0, 0.16, 0]}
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
        <mesh position={[0, 1.88, 3.9]} rotation={[0.28, 0, 0]}>
          <boxGeometry args={[1.68, 0.72, 3.0]} />
          <meshPhysicalMaterial color="#0b3154" metalness={0.95} roughness={0.05} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 4.4, 1.32, -0.5]} rotation={[0, side * -0.24, side * -0.05]} castShadow>
              <boxGeometry args={[6.4, 0.28, 3.3]} />
              <meshStandardMaterial color="#161f2d" metalness={0.84} roughness={0.32} />
            </mesh>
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
          </group>
        ))}
      </group>
    </group>
  );
};
