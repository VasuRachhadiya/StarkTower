import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { NpcSpec } from '../types/tower';

const NpcFigure: React.FC<{ npc: NpcSpec; index: number }> = ({ npc, index }) => {
  const rootRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const start = new THREE.Vector3(...npc.position);
  const end = npc.patrolTo ? new THREE.Vector3(...npc.patrolTo) : null;

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + index * 1.37;
    if (!rootRef.current) return;

    // Patrolling / walking back and forth smoothly
    if ((npc.activity === 'patrol' || npc.activity === 'walking') && end) {
      const s = Math.sin(t * 0.42) * 0.5 + 0.5;
      rootRef.current.position.lerpVectors(start, end, s);
      const forward = Math.cos(t * 0.42) >= 0;
      const dx = end.x - start.x;
      const dz = end.z - start.z;
      rootRef.current.rotation.y = Math.atan2(forward ? dx : -dx, forward ? dz : -dz);
      const stride = Math.sin(t * 5.2) * 0.45;
      if (leftArmRef.current) leftArmRef.current.rotation.x = stride;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -stride;
      if (leftLegRef.current) leftLegRef.current.rotation.x = -stride;
      if (rightLegRef.current) rightLegRef.current.rotation.x = stride;
    } else if (npc.activity === 'typing' || npc.activity === 'gaming') {
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.8 + Math.sin(t * 9.0) * 0.14;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.8 + Math.cos(t * 8.4) * 0.14;
    } else if (npc.activity === 'sparring') {
      if (leftArmRef.current) leftArmRef.current.rotation.x = -1.2 + Math.sin(t * 6.5) * 0.45;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -1.2 - Math.sin(t * 6.5) * 0.45;
      rootRef.current.position.y = npc.position[1] + Math.abs(Math.sin(t * 3.5)) * 0.08;
    } else if (npc.activity === 'swimming') {
      rootRef.current.rotation.x = Math.PI / 2;
      rootRef.current.position.x = npc.position[0] + Math.sin(t * 0.55) * 1.4;
      if (leftArmRef.current) leftArmRef.current.rotation.x = t * 3.2;
      if (rightArmRef.current) rightArmRef.current.rotation.x = t * 3.2 + Math.PI;
    } else {
      // Gentle breathing / idle sway
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t * 1.4) * 0.08;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.sin(t * 1.4) * 0.08;
    }
  });

  return (
    <group
      ref={rootRef}
      position={npc.position}
      rotation={[0, npc.rotationY ?? 0, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Legs */}
      <mesh ref={leftLegRef} position={[-0.12, 0.42, 0]}>
        <boxGeometry args={[0.16, 0.78, 0.18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.78} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.12, 0.42, 0]}>
        <boxGeometry args={[0.16, 0.78, 0.18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.78} />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 1.08, 0]}>
        <boxGeometry args={[0.42, 0.62, 0.24]} />
        <meshStandardMaterial
          color={npc.suitColor}
          metalness={npc.isHero ? 0.35 : 0.1}
          roughness={0.62}
        />
      </mesh>
      {/* Arms */}
      <mesh ref={leftArmRef} position={[-0.29, 1.08, 0]}>
        <boxGeometry args={[0.14, 0.56, 0.14]} />
        <meshStandardMaterial color={npc.suitColor} roughness={0.65} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.29, 1.08, 0]}>
        <boxGeometry args={[0.14, 0.56, 0.14]} />
        <meshStandardMaterial color={npc.suitColor} roughness={0.65} />
      </mesh>
      {/* Head + Hair */}
      <mesh position={[0, 1.56, 0]}>
        <sphereGeometry args={[0.175, 14, 12]} />
        <meshStandardMaterial color={npc.skinColor} roughness={0.72} />
      </mesh>
      <mesh position={[0, 1.64, -0.02]}>
        <sphereGeometry args={[0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        <meshStandardMaterial color={npc.hairColor} roughness={0.85} />
      </mesh>
      {/* Glowing chest core badge on Founder Marcus Vance */}
      {npc.heroTag === 'marcus' && (
        <mesh position={[0, 1.15, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.02, 10]} />
          <meshStandardMaterial color="#e0faff" emissive="#00e5ff" emissiveIntensity={3.5} toneMapped={false} />
        </mesh>
      )}
      {/* Subtle hero ring underfoot */}
      {npc.isHero && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.46, 20]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.55} />
        </mesh>
      )}
      {/* Hover name badge */}
      {hovered && (
        <Html position={[0, 2.05, 0]} center distanceFactor={24} style={{ pointerEvents: 'none' }}>
          <div className="px-2 py-0.5 rounded bg-slate-950/90 border border-cyan-400/60 text-[10px] whitespace-nowrap">
            <span className="font-semibold text-cyan-200">{npc.name}</span>
            <span className="text-slate-400 ml-1.5">• {npc.role}</span>
          </div>
        </Html>
      )}
    </group>
  );
};

export const LivingNPCs: React.FC<{ npcs: NpcSpec[] }> = ({ npcs }) => (
  <group name="living-npcs">
    {npcs.map((npc, i) => (
      <NpcFigure key={npc.id} npc={npc} index={i} />
    ))}
  </group>
);
