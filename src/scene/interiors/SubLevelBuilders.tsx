import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FloorDef } from '../../types/tower';
import { getCodeScreenTexture, getHazardStripeTexture, getParkingStripeTexture } from '../../utils/textures';

const CarModel: React.FC<{ position: [number, number, number]; color: string; rotY?: number }> = ({ position, color, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.45, 0]} castShadow>
      <boxGeometry args={[1.95, 0.62, 4.3]} />
      <meshStandardMaterial color={color} metalness={0.85} roughness={0.2} />
    </mesh>
    <mesh position={[0, 0.92, -0.25]}>
      <boxGeometry args={[1.6, 0.48, 2.05]} />
      <meshPhysicalMaterial color="#0b1f33" metalness={0.9} roughness={0.08} />
    </mesh>
    {/* Headlights */}
    {[-0.65, 0.65].map((x) => (
      <mesh key={x} position={[x, 0.46, 2.16]}>
        <boxGeometry args={[0.38, 0.14, 0.05]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.6} />
      </mesh>
    ))}
    {/* Wheels */}
    {[[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]].map(([wx, wz], i) => (
      <mesh key={i} position={[wx, 0.3, wz]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.3, 0.3, 0.24, 12]} />
        <meshStandardMaterial color="#111827" roughness={0.85} />
      </mesh>
    ))}
  </group>
);

export const SubLevelInterior: React.FC<{ floor: FloorDef }> = ({ floor }) => {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const screenTex = getCodeScreenTexture();
  const parkTex = getParkingStripeTexture();
  const hazardTex = getHazardStripeTexture();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ring1Ref.current) ring1Ref.current.rotation.z = t * 0.9;
    if (ring2Ref.current) ring2Ref.current.rotation.y = -t * 0.65;
    if (coreRef.current) {
      const mat = coreRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 3.2 + Math.sin(t * 3.5) * 0.7;
    }
  });

  if (floor.archetype === 'arc_reactor') {
    return (
      <group>
        {/* Massive Self-Sustaining B3 Arc Reactor Chamber */}
        <group position={[0, 1.8, 12.2]}>
          <mesh ref={coreRef}>
            <cylinderGeometry args={[1.65, 1.65, 2.8, 24]} />
            <meshStandardMaterial color="#e0faff" emissive="#00e5ff" emissiveIntensity={3.5} toneMapped={false} />
          </mesh>
          <mesh ref={ring1Ref} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[3.9, 0.45, 14, 48]} />
            <meshStandardMaterial color="#bae6fd" emissive="#22d3ee" emissiveIntensity={2.6} toneMapped={false} />
          </mesh>
          <mesh ref={ring2Ref}>
            <torusGeometry args={[5.0, 0.28, 12, 48]} />
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.25} />
          </mesh>
          {/* 10 radial cooling conduits */}
          {Array.from({ length: 10 }, (_, i) => {
            const ang = (i / 10) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(ang) * 4.4, 0, Math.sin(ang) * 4.4]}
                rotation={[0, -ang, 0]}
              >
                <boxGeometry args={[1.6, 2.6, 0.48]} />
                <meshStandardMaterial color="#1e293b" metalness={0.88} roughness={0.28} />
              </mesh>
            );
          })}
          {/* Undersea Manhattan power cables fanning outward */}
          {[-14, -7, 7, 14].map((cx) => (
            <mesh key={cx} position={[cx, -1.65, 0]}>
              <boxGeometry args={[0.7, 0.24, 14]} />
              <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={1.2} />
            </mesh>
          ))}
        </group>

        {/* Grated Steel Catwalk ring & Telemetry Screens */}
        <mesh position={[-14, 1.35, 12]} rotation={[0, 0.6, 0]}>
          <boxGeometry args={[4.2, 1.6, 0.14]} />
          <meshStandardMaterial map={screenTex} emissive="#38bdf8" emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[14, 1.35, 12]} rotation={[0, -0.6, 0]}>
          <boxGeometry args={[4.2, 1.6, 0.14]} />
          <meshStandardMaterial map={screenTex} emissive="#38bdf8" emissiveIntensity={0.9} />
        </mesh>
        {/* Backup capacitor pillars */}
        {[-19, -15, 15, 19].map((px) => (
          <mesh key={px} position={[px, 1.6, -12]}>
            <cylinderGeometry args={[0.9, 1.1, 3.2, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
          </mesh>
        ))}
        <pointLight position={[0, 2.5, 12.2]} color="#00e5ff" intensity={22} distance={32} />
      </group>
    );
  }

  if (floor.archetype === 'underground_parking') {
    return (
      <group>
        {/* Lane markings overlay (offset cleanly above slab finish) */}
        <mesh position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[52, 39]} />
          <meshStandardMaterial map={parkTex} roughness={0.82} />
        </mesh>
        {/* Supercar & Audi R8 fleet bays */}
        <CarModel position={[-18, 0, 12]} color="#e2e8f0" />
        <CarModel position={[-13, 0, 12]} color="#dc2626" />
        <CarModel position={[-8, 0, 12]} color="#0f172a" />
        <CarModel position={[-18, 0, -12]} color="#38bdf8" rotY={Math.PI} />
        <CarModel position={[-12, 0, -12]} color="#eab308" rotY={Math.PI} />
        {/* EV Chargers */}
        {[-18, -13, -8].map((ex) => (
          <mesh key={ex} position={[ex, 0.9, 16.5]}>
            <boxGeometry args={[0.5, 1.8, 0.4]} />
            <meshStandardMaterial color="#0f172a" emissive="#22c55e" emissiveIntensity={0.65} />
          </mesh>
        ))}
        {/* Heavy Freight Loading Dock & Cargo Pallets */}
        <mesh position={[15, 0.25, -13]}>
          <boxGeometry args={[14, 0.5, 8]} />
          <meshStandardMaterial map={hazardTex} />
        </mesh>
        {[11, 14.2, 17.5].map((cx, i) => (
          <mesh key={cx} position={[cx, 1.25, -13]}>
            <boxGeometry args={[2.1, 1.6 + (i % 2) * 0.5, 2.1]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#b45309' : '#475569'} roughness={0.65} />
          </mesh>
        ))}
      </group>
    );
  }

  // B1 Store Rooms, Vaults & Utility Plant
  return (
    <group>
      {/* High-density storage shelving aisles */}
      {[-20, -16, -12].map((sx) => (
        <group key={sx} position={[sx, 0, 12]}>
          <mesh position={[0, 1.4, 0]}>
            <boxGeometry args={[1.3, 2.8, 7.5]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} />
          </mesh>
          {[-2.2, 0, 2.2].map((cz) => (
            <mesh key={cz} position={[0, 1.35, cz]}>
              <boxGeometry args={[1.45, 0.85, 1.2]} />
              <meshStandardMaterial color="#ca8a04" roughness={0.65} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Industrial HVAC & Electrical Transformers */}
      {[10, 15, 20].map((tx) => (
        <group key={tx} position={[tx, 0, 12]}>
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[3.2, 2.7, 4.6]} />
            <meshStandardMaterial color="#374151" metalness={0.72} roughness={0.38} />
          </mesh>
          <mesh position={[0, 2.8, 0]}>
            <boxGeometry args={[2.6, 0.25, 4.0]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.45} />
          </mesh>
        </group>
      ))}
      {/* Backup generator bank */}
      <mesh position={[0, 1.2, -13]}>
        <boxGeometry args={[18, 2.4, 4.2]} />
        <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
};
