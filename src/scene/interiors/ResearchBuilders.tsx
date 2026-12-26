import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FloorDef } from '../../types/tower';
import { getCodeScreenTexture } from '../../utils/textures';

export const ResearchInterior: React.FC<{ floor: FloorDef }> = ({ floor }) => {
  const holoRef = useRef<THREE.Mesh>(null);
  const armRef = useRef<THREE.Mesh>(null);
  const codeTex = getCodeScreenTexture();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (holoRef.current) {
      holoRef.current.rotation.y = t * 0.7;
      holoRef.current.position.y = 1.65 + Math.sin(t * 2) * 0.1;
    }
    if (armRef.current) {
      armRef.current.rotation.z = Math.sin(t * 1.1) * 0.35;
    }
  });

  const isShield = floor.archetype === 'classified_bio_shield';
  const isProto = floor.archetype === 'ai_materials_lab';

  return (
    <group>
      {/* Central Holographic CAD / Prototype Display Table */}
      <group position={[-10.5, 0, 8.8]}>
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[2.0, 2.2, 1.1, 20]} />
          <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh ref={holoRef} position={[0, 1.65, 0]}>
          <octahedronGeometry args={[0.92, 0]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive={floor.accentColor}
            emissiveIntensity={2.0}
            wireframe
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Lab Benches & Scanners */}
      {[9.5, 13.5].map((lx) => (
        <group key={lx} position={[lx, 0, 8.8]}>
          <mesh position={[0, 0.48, 0]}>
            <boxGeometry args={[3.1, 0.96, 1.3]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[0, 1.25, -0.3]}>
            <boxGeometry args={[1.6, 0.58, 0.08]} />
            <meshStandardMaterial map={codeTex} emissive={floor.accentColor} emissiveIntensity={0.95} />
          </mesh>
        </group>
      ))}

      {/* Cleanroom Glass Containment Cylinders for Bio / SHIELD Labs */}
      {isShield &&
        [-13, -9.5, 10, 13.5].map((cx) => (
          <group key={cx} position={[cx, 0, -7.8]}>
            <mesh position={[0, 1.5, 0]}>
              <cylinderGeometry args={[0.95, 0.95, 2.8, 20]} />
              <meshPhysicalMaterial
                color="#fda4af"
                emissive="#f43f5e"
                emissiveIntensity={0.45}
                transparent
                opacity={0.34}
                roughness={0.08}
              />
            </mesh>
            <mesh position={[0, 2.95, 0]}>
              <cylinderGeometry args={[1.05, 1.05, 0.25, 20]} />
              <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.25} />
            </mesh>
          </group>
        ))}

      {/* Articulated Robotic Test Arm on Prototype Labs */}
      {isProto && (
        <group position={[10, 0, -7.6]}>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.65, 0.85, 0.8, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.85} />
          </mesh>
          <mesh ref={armRef} position={[0, 1.45, 0]}>
            <boxGeometry args={[0.28, 1.9, 0.28]} />
            <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={0.6} />
          </mesh>
        </group>
      )}
    </group>
  );
};
