import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FloorDef } from '../../types/tower';
import { getCodeScreenTexture } from '../../utils/textures';

export const AvengersInterior: React.FC<{ floor: FloorDef }> = ({ floor }) => {
  const spinRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const waterRef = useRef<THREE.Mesh>(null);
  const codeTex = getCodeScreenTexture();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (spinRef.current) {
      spinRef.current.rotation.y = t * 0.65;
      spinRef.current.rotation.x = Math.sin(t * 0.4) * 0.2;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = -t * 0.5;
    }
    if (waterRef.current) {
      const m = waterRef.current.material as THREE.MeshPhysicalMaterial;
      m.emissiveIntensity = 0.55 + Math.sin(t * 2.0) * 0.12;
    }
  });

  switch (floor.archetype) {
    case 'penthouse_lower':
      return (
        <group>
          {/* Iconic Sunken Avengers Lounge Sofas */}
          {[-9.8, -6.4].map((sx) => (
            <mesh key={sx} position={[sx, 0.42, 7.6]}>
              <boxGeometry args={[3.0, 0.84, 1.3]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.88} />
            </mesh>
          ))}
          <mesh position={[-8.1, 0.36, 5.4]}>
            <boxGeometry args={[3.8, 0.16, 1.8]} />
            <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.48} roughness={0.08} />
          </mesh>
          {/* Glowing Illuminated Penthouse Bar & Gourmet Kitchen Island */}
          <group position={[9.2, 0, 7.6]}>
            <mesh position={[0, 0.58, 0]}>
              <boxGeometry args={[5.6, 1.16, 1.5]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.22} />
            </mesh>
            <mesh position={[0, 1.18, 0]}>
              <boxGeometry args={[5.8, 0.08, 1.6]} />
              <meshStandardMaterial color="#fef3c7" emissive="#f59e0b" emissiveIntensity={1.6} toneMapped={false} />
            </mesh>
            {/* Bar stools */}
            {[-2.0, -0.7, 0.7, 2.0].map((bx) => (
              <mesh key={bx} position={[bx, 0.45, -1.2]}>
                <cylinderGeometry args={[0.25, 0.25, 0.9, 12]} />
                <meshStandardMaterial color="#334155" metalness={0.8} />
              </mesh>
            ))}
          </group>
          {/* Open Floating Glass & Steel Split-Level Staircase up to F81 */}
          <group position={[-1.0, 0, 7.0]}>
            <mesh position={[0.1, 1.75, 0]} rotation={[0, 0, 0.76]}>
              <boxGeometry args={[5.1, 0.16, 0.24]} />
              <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.22} />
            </mesh>
            {Array.from({ length: 10 }, (_, i) => (
              <mesh key={i} position={[i * 0.36 - 1.6, i * 0.35 + 0.16, 0]}>
                <boxGeometry args={[0.9, 0.09, 1.62]} />
                <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.68} roughness={0.08} metalness={0.5} />
              </mesh>
            ))}
            {[-0.82, 0.82].map((gz) => (
              <mesh key={gz} position={[0.1, 2.25, gz]} rotation={[0, 0, 0.76]}>
                <boxGeometry args={[4.9, 0.92, 0.05]} />
                <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.28} roughness={0.08} />
              </mesh>
            ))}
          </group>
          {/* Mission Briefing Hologram */}
          <mesh ref={spinRef} position={[-1.0, 2.0, 9.6]}>
            <octahedronGeometry args={[0.68, 0]} />
            <meshStandardMaterial color="#e0faff" emissive="#38bdf8" emissiveIntensity={2.0} wireframe toneMapped={false} />
          </mesh>
        </group>
      );

    case 'penthouse_upper':
      return (
        <group>
          {/* Upper Mezzanine Glass Railing Overlook */}
          <mesh position={[0, 0.6, 8.8]}>
            <boxGeometry args={[20, 1.15, 0.1]} />
            <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.28} roughness={0.08} />
          </mesh>
          {/* Strategy Consoles */}
          {[-8.5, 8.5].map((cx) => (
            <mesh key={cx} position={[cx, 0.95, 7.2]}>
              <boxGeometry args={[3.4, 0.9, 1.1]} />
              <meshStandardMaterial map={codeTex} emissive="#38bdf8" emissiveIntensity={1.1} />
            </mesh>
          ))}
        </group>
      );

    case 'sky_pool':
      return (
        <group>
          {/* Heated Glass-Edge Sky Infinity Swimming Pool */}
          <mesh ref={waterRef} position={[0, 0.25, 7.4]}>
            <boxGeometry args={[12.5, 0.48, 5.2]} />
            <meshPhysicalMaterial
              color="#06b6d4"
              emissive="#0891b2"
              emissiveIntensity={0.6}
              transparent
              opacity={0.78}
              roughness={0.08}
              metalness={0.2}
            />
          </mesh>
          {/* Pool deck loungers */}
          {[-8.6, -6.8, 6.8, 8.6].map((lx) => (
            <mesh key={lx} position={[lx, 0.28, 7.2]}>
              <boxGeometry args={[1.0, 0.35, 2.2]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.8} />
            </mesh>
          ))}
          {/* Cedar Sauna Room */}
          <mesh position={[-8.8, 1.35, -6.8]}>
            <boxGeometry args={[4.4, 2.6, 3.6]} />
            <meshStandardMaterial color="#92400e" roughness={0.65} />
          </mesh>
          <pointLight position={[0, 2.4, 7.4]} color="#22d3ee" intensity={18} distance={24} />
        </group>
      );

    case 'gaming_entertainment':
      return (
        <group>
          {/* Neon-Lit Arcade Cabinets */}
          {[-9.8, -8.3, -6.8, -5.3].map((ax, i) => (
            <mesh key={ax} position={[ax, 1.05, 7.2]}>
              <boxGeometry args={[0.9, 2.1, 0.9]} />
              <meshStandardMaterial
                color="#18182b"
                emissive={['#ec4899', '#8b5cf6', '#06b6d4', '#f59e0b'][i]}
                emissiveIntensity={1.2}
              />
            </mesh>
          ))}
          {/* Tiered Home Cinema Screen & Seating */}
          <mesh position={[7.4, 1.65, 9.2]}>
            <planeGeometry args={[5.8, 2.4]} />
            <meshStandardMaterial map={codeTex} emissive="#a855f7" emissiveIntensity={1.0} />
          </mesh>
          {[5.8, 7.4].map((sz) => (
            <mesh key={sz} position={[7.4, 0.45, sz]}>
              <boxGeometry args={[4.4, 0.9, 1.0]} />
              <meshStandardMaterial color="#4c1d95" roughness={0.82} />
            </mesh>
          ))}
        </group>
      );

    case 'grand_kitchen':
      return (
        <group>
          {/* Stainless steel chef prep islands */}
          {[-8.5, -5.2].map((kx) => (
            <mesh key={kx} position={[kx, 0.52, 6.2]}>
              <boxGeometry args={[2.6, 1.04, 1.4]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
            </mesh>
          ))}
          {/* Communal dining banquet table */}
          <mesh position={[7.4, 0.46, 6.2]}>
            <boxGeometry args={[5.6, 0.14, 2.1]} />
            <meshStandardMaterial color="#78350f" roughness={0.4} />
          </mesh>
        </group>
      );

    case 'grand_social_hall':
      return (
        <group>
          {/* Grand Piano */}
          <group position={[-4.5, 0, 6.2]}>
            <mesh position={[0, 0.72, 0]}>
              <boxGeometry args={[2.1, 0.35, 1.6]} />
              <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.12} />
            </mesh>
          </group>
          {/* Glowing Fireplace */}
          <mesh position={[4.5, 0.95, 7.8]}>
            <boxGeometry args={[3.4, 1.9, 0.8]} />
            <meshStandardMaterial color="#1f2937" />
          </mesh>
          <mesh position={[4.5, 0.55, 7.36]}>
            <boxGeometry args={[1.9, 0.65, 0.15]} />
            <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={2.8} toneMapped={false} />
          </mesh>
        </group>
      );

    case 'guest_bedrooms':
    case 'avengers_apartments': {
      const colors =
        floor.floor === 88
          ? ['#1d4ed8', '#991b1b', '#d97706'] // Steve / Natasha / Thor
          : floor.floor === 89
            ? ['#0284c7', '#6d28d9', '#15803d'] // Tony&Pepper / Clint / Bruce
            : ['#7c3aed', '#0284c7', '#475569'];
      return (
        <group>
          {[-7.2, 0, 6.6].map((bx, i) => (
            <group key={bx} position={[bx, 0, 5.2]}>
              {/* King bed */}
              <mesh position={[0, 0.34, 0]}>
                <boxGeometry args={[2.4, 0.68, 2.2]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.42, 0.5]}>
                <boxGeometry args={[2.42, 0.55, 1.1]} />
                <meshStandardMaterial color={colors[i % colors.length]} roughness={0.82} />
              </mesh>
              {/* Glass divider */}
              <mesh position={[2.8, 1.4, -0.5]}>
                <boxGeometry args={[0.08, 2.8, 3.6]} />
                <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.22} />
              </mesh>
            </group>
          ))}
        </group>
      );
    }

    case 'combat_gym':
      return (
        <group>
          {/* Sparring mat */}
          <mesh position={[-5.8, 0.08, 5.0]}>
            <boxGeometry args={[5.4, 0.16, 4.4]} />
            <meshStandardMaterial color="#991b1b" roughness={0.85} />
          </mesh>
          {/* Hanging Heavy Punching Bags */}
          {[-7.6, -4.4].map((bx) => (
            <mesh key={bx} position={[bx, 1.65, 5.4]}>
              <cylinderGeometry args={[0.32, 0.32, 1.45, 14]} />
              <meshStandardMaterial color="#18181b" roughness={0.68} />
            </mesh>
          ))}
          {/* Weapons & Gear Armory Cases */}
          {[4.8, 6.8].map((ax) => (
            <mesh key={ax} position={[ax, 1.35, 5.2]}>
              <boxGeometry args={[1.4, 2.6, 0.85]} />
              <meshPhysicalMaterial color="#bae6fd" emissive="#f97316" emissiveIntensity={0.35} transparent opacity={0.36} />
            </mesh>
          ))}
        </group>
      );

    case 'banner_lab':
      return (
        <group>
          {/* Glowing DNA / Chitauri Bio Containment Cylinders */}
          {[-4.2, 4.2].map((cx) => (
            <mesh key={cx} position={[cx, 1.35, 4.8]}>
              <cylinderGeometry args={[0.72, 0.72, 2.7, 18]} />
              <meshPhysicalMaterial color="#86efac" emissive="#22c55e" emissiveIntensity={0.95} transparent opacity={0.42} />
            </mesh>
          ))}
          {/* Alien Tech Research Table */}
          <mesh ref={spinRef} position={[0, 1.55, 4.8]}>
            <torusKnotGeometry args={[0.48, 0.12, 40, 8]} />
            <meshStandardMaterial color="#dcfce7" emissive="#22c55e" emissiveIntensity={2.2} wireframe toneMapped={false} />
          </mesh>
        </group>
      );

    case 'medical_cradle':
      return (
        <group>
          {/* Glowing Regeneration Cradle (Vision Origin!) */}
          <group position={[0, 0, 4.6]}>
            <mesh position={[0, 0.55, 0]}>
              <boxGeometry args={[1.6, 0.7, 2.8]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.65} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.15, 0]}>
              <boxGeometry args={[1.45, 0.8, 2.5]} />
              <meshStandardMaterial color="#a5f3fc" emissive="#22d3ee" emissiveIntensity={2.4} transparent opacity={0.58} toneMapped={false} />
            </mesh>
          </group>
          {/* Recovery beds */}
          {[-4.2, 4.2].map((mx) => (
            <mesh key={mx} position={[mx, 0.42, 4.6]}>
              <boxGeometry args={[1.2, 0.65, 2.2]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.55} />
            </mesh>
          ))}
          <pointLight position={[0, 2.2, 4.6]} color="#22d3ee" intensity={18} distance={20} />
        </group>
      );

    case 'apex_ai_core':
      return (
        <group>
          {/* Central Golden-Orange & Cyan J.A.R.V.I.S. AI Neural Sphere */}
          <group position={[0, 1.85, 4.2]}>
            <mesh ref={spinRef}>
              <icosahedronGeometry args={[1.25, 2]} />
              <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={3.2} wireframe toneMapped={false} />
            </mesh>
            <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[2.1, 0.14, 12, 48]} />
              <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={2.8} toneMapped={false} />
            </mesh>
          </group>
          <pointLight position={[0, 2.4, 4.2]} color="#f59e0b" intensity={26} distance={28} />
        </group>
      );

    default:
      return null;
  }
};
