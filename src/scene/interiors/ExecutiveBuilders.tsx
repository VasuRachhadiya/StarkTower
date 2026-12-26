import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FloorDef } from '../../types/tower';
import { getCodeScreenTexture } from '../../utils/textures';

const ARMOR_COLORS: Array<{ body: string; accent: string }> = [
  { body: '#64748b', accent: '#94a3b8' }, // Mark I
  { body: '#cbd5e1', accent: '#e2e8f0' }, // Mark II
  { body: '#b91c1c', accent: '#f59e0b' }, // Mark III
  { body: '#991b1b', accent: '#fbbf24' }, // Mark IV
  { body: '#dc2626', accent: '#cbd5e1' }, // Mark V Suitcase
  { body: '#7f1d1d', accent: '#eab308' }, // Mark VI
  { body: '#334155', accent: '#e2e8f0' }, // War Machine / XLII
];

/** Articulated Dum-E / U robotic workshop arm */
const DumeRobot: React.FC<{ position: [number, number, number]; phase: number }> = ({ position, phase }) => {
  const armRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (armRef.current) {
      armRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.7 + phase) * 0.7;
      armRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.1 + phase) * 0.14;
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.48, 0.55, 0.44, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
      </mesh>
      <group ref={armRef} position={[0, 0.44, 0]}>
        <mesh position={[0, 0.65, 0]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.18, 1.35, 0.18]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.3, 0.55]} rotation={[1.0, 0, 0]}>
          <boxGeometry args={[0.14, 1.15, 0.14]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
        </mesh>
        {/* Claw sensor light */}
        <mesh position={[0, 1.55, 1.0]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2.0} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

export const ExecutiveInterior: React.FC<{ floor: FloorDef }> = ({ floor }) => {
  const globeRef = useRef<THREE.Mesh>(null);
  const codeTex = getCodeScreenTexture();

  useFrame(({ clock }) => {
    if (globeRef.current) globeRef.current.rotation.y = clock.elapsedTime * 0.55;
  });

  if (floor.archetype === 'workshop_armor') {
    return (
      <group>
        {/* Glowing Hall of Armor Alcoves (Mark I–XLII inspired!) */}
        <group position={[-10.2, 0, 8.8]}>
          {ARMOR_COLORS.map((armor, idx) => {
            const x = (idx - 3) * 1.48;
            return (
              <group key={idx} position={[x, 0, 0]}>
                {/* Alcove frame */}
                <mesh position={[0, 1.45, -0.55]}>
                  <boxGeometry args={[1.32, 2.9, 0.2]} />
                  <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.25} />
                </mesh>
                <mesh position={[0, 0.08, 0]}>
                  <cylinderGeometry args={[0.55, 0.62, 0.16, 16]} />
                  <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} toneMapped={false} />
                </mesh>
                {/* Armored suit silhouette */}
                <mesh position={[0, 1.25, 0]}>
                  <boxGeometry args={[0.56, 0.78, 0.34]} />
                  <meshStandardMaterial color={armor.body} metalness={0.92} roughness={0.18} />
                </mesh>
                <mesh position={[0, 1.88, 0]}>
                  <sphereGeometry args={[0.2, 12, 12]} />
                  <meshStandardMaterial color={armor.accent} metalness={0.94} roughness={0.15} />
                </mesh>
                {/* Legs */}
                {[-0.14, 0.14].map((lx) => (
                  <mesh key={lx} position={[lx, 0.5, 0]}>
                    <boxGeometry args={[0.18, 0.78, 0.24]} />
                    <meshStandardMaterial color={armor.body} metalness={0.9} roughness={0.22} />
                  </mesh>
                ))}
                {/* Chest Arc Reactor */}
                <mesh position={[0, 1.38, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.08, 0.08, 0.04, 12]} />
                  <meshStandardMaterial color="#e0faff" emissive="#00e5ff" emissiveIntensity={3.5} toneMapped={false} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* Holographic 3D Suit Design Table */}
        <group position={[9.6, 0, 8.2]}>
          <mesh position={[0, 0.52, 0]}>
            <boxGeometry args={[4.4, 1.04, 2.2]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh ref={globeRef} position={[0, 1.65, 0]}>
            <torusKnotGeometry args={[0.52, 0.14, 48, 8]} />
            <meshStandardMaterial color="#e0faff" emissive="#38bdf8" emissiveIntensity={2.2} wireframe toneMapped={false} />
          </mesh>
        </group>

        {/* Dum-E & U Articulated Robotic Arms */}
        <DumeRobot position={[6.2, 0, 7.6]} phase={0} />
        <DumeRobot position={[13.0, 0, 8.8]} phase={2.1} />

        {/* Supercar hydraulic lift platform & Audi R8 silhouette */}
        <group position={[-11.2, 0, -7.8]}>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[3.4, 0.36, 5.4]} />
            <meshStandardMaterial color="#334155" metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <boxGeometry args={[1.95, 0.65, 4.3]} />
            <meshStandardMaterial color="#dc2626" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>

        <pointLight position={[9.6, 2.5, 8.2]} color="#38bdf8" intensity={18} distance={24} />
        <pointLight position={[-10.2, 2.4, 8.8]} color="#f59e0b" intensity={10} distance={22} />
      </group>
    );
  }

  // Floors 76, 77 (Pepper CEO Suite), 78 (Tony Office & Boardroom)
  const isCEO = floor.archetype === 'ceo_suite';
  const isTony = floor.archetype === 'tony_office';

  return (
    <group>
      {/* Sleek internal open glass & steel staircase connecting F76–F78 */}
      <group position={[-0.6, 0, 8.4]}>
        <mesh position={[0.1, 1.75, 0]} rotation={[0, 0, 0.78]}>
          <boxGeometry args={[5.0, 0.16, 0.24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.88} roughness={0.25} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[i * 0.36 - 1.6, i * 0.35 + 0.16, 0]}>
            <boxGeometry args={[0.85, 0.1, 1.55]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.22} />
          </mesh>
        ))}
        {/* Sleek glass balustrades */}
        {[-0.78, 0.78].map((gz) => (
          <mesh key={gz} position={[0.1, 2.25, gz]} rotation={[0, 0, 0.78]}>
            <boxGeometry args={[4.8, 0.95, 0.05]} />
            <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.28} roughness={0.08} />
          </mesh>
        ))}
      </group>

      {/* Executive desk or sculptural lounge */}
      <mesh position={[9.6, 0.78, 8.4]} castShadow>
        <boxGeometry args={[isTony ? 6.2 : 4.2, 0.16, isTony ? 2.4 : 1.8]} />
        <meshStandardMaterial color={isCEO ? '#5c3a21' : '#1e293b'} roughness={0.32} metalness={isTony ? 0.65 : 0.12} />
      </mesh>
      {isTony && (
        <mesh ref={globeRef} position={[9.6, 1.65, 8.4]}>
          <icosahedronGeometry args={[0.75, 1]} />
          <meshStandardMaterial color="#e0faff" emissive="#38bdf8" emissiveIntensity={2.2} wireframe toneMapped={false} />
        </mesh>
      )}
      {!isTony && (
        <mesh position={[9.6, 1.32, 8.0]}>
          <boxGeometry args={[1.8, 0.68, 0.08]} />
          <meshStandardMaterial map={codeTex} emissive="#f59e0b" emissiveIntensity={0.65} />
        </mesh>
      )}

      {/* Lounge sofas */}
      {[-10.2, -7.2].map((lx) => (
        <mesh key={lx} position={[lx, 0.44, 8.4]}>
          <boxGeometry args={[2.6, 0.88, 1.1]} />
          <meshStandardMaterial color={isCEO ? '#78350f' : '#334155'} roughness={0.82} />
        </mesh>
      ))}
    </group>
  );
};
