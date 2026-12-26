import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getMarbleFloorTexture, getSignageBannerTexture } from '../../utils/textures';

export const LobbyGarageInterior: React.FC = () => {
  const globeRef = useRef<THREE.Mesh>(null);
  const marbleTex = getMarbleFloorTexture();
  const bannerTex = getSignageBannerTexture('STARK INDUSTRIES', '#051529', '#38bdf8');

  useFrame(({ clock }) => {
    if (globeRef.current) {
      globeRef.current.rotation.y = clock.elapsedTime * 0.4;
      globeRef.current.rotation.x = Math.sin(clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <group>
      {/* Polished marble lobby floor (cleanly 0.03m above F01 floor finish) */}
      <mesh position={[0, 0.07, 9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[52, 24]} />
        <meshStandardMaterial map={marbleTex} roughness={0.18} metalness={0.15} />
      </mesh>

      {/* Curved Stark Industries Reception Desk */}
      <group position={[0, 0, 11.2]}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[3.4, 3.6, 1.3, 28, 1, false, Math.PI * 0.15, Math.PI * 0.7]} />
          <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.32, 0]}>
          <torusGeometry args={[3.5, 0.08, 8, 28, Math.PI * 0.7]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      </group>

      {/* Stark Expo Holographic Globe Sculpture */}
      <group position={[-12, 0, 12.5]}>
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[2.1, 2.5, 1.1, 24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh ref={globeRef} position={[0, 2.25, 0]}>
          <icosahedronGeometry args={[1.45, 1]} />
          <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={1.8} wireframe toneMapped={false} />
        </mesh>
      </group>

      {/* Security Turnstiles / Biometric Scanners */}
      {[-5.5, -3.5, -1.5, 0.5, 2.5].map((tx) => (
        <mesh key={tx} position={[tx, 0.55, 6.2]}>
          <boxGeometry args={[0.25, 1.1, 1.6]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {/* Reception Branding Wall */}
      <mesh position={[0, 2.1, 4.15]}>
        <planeGeometry args={[11, 2.2]} />
        <meshStandardMaterial map={bannerTex} emissive="#0ea5e9" emissiveIntensity={0.35} />
      </mesh>

      {/* Lobby Waiting Lounge Sofas & Plants */}
      {[12, 16].map((lx) => (
        <mesh key={lx} position={[lx, 0.42, 13.8]}>
          <boxGeometry args={[3.2, 0.84, 1.1]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.85} />
        </mesh>
      ))}
      {[-19, 19].map((px) => (
        <group key={px} position={[px, 0, 17]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.6, 0.48, 0.9, 12]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <dodecahedronGeometry args={[0.95, 0]} />
            <meshStandardMaterial color="#166534" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Rear Hidden Private Avengers Garage (concealed behind biometric blast door at z=-6.2) */}
      <mesh position={[0, 0.07, -13.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[48, 15]} />
        <meshStandardMaterial color="#1e242e" roughness={0.55} metalness={0.28} />
      </mesh>
      {/* Partition wall hiding the private garage */}
      {[-16, 16].map((wx) => (
        <mesh key={wx} position={[wx, 1.8, -6.2]}>
          <boxGeometry args={[28, 3.6, 0.35]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
      {/* Tony Stark's Private Supercar Collection */}
      {[
        { x: -11, c: '#b91c1c' },
        { x: -4.5, c: '#e2e8f0' },
        { x: 4.5, c: '#0284c7' },
        { x: 11, c: '#eab308' },
      ].map(({ x, c }) => (
        <group key={x} position={[x, 0, -13]}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[2.0, 0.65, 4.4]} />
            <meshStandardMaterial color={c} metalness={0.9} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.92, -0.25]}>
            <boxGeometry args={[1.65, 0.46, 2.1]} />
            <meshPhysicalMaterial color="#091a2d" metalness={0.95} roughness={0.05} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
