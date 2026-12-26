import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useTowerStore } from '../store/useTowerStore';
import type { DoorSpec } from '../types/tower';
import { getHazardStripeTexture } from '../utils/textures';

interface InteractiveDoorProps {
  door: DoorSpec;
}

/**
 * Physical interactive architectural door:
 * - Supports hinged glass/wood/stairwell doors, sliding glass doors, heavy blast doors, and oversized freight double doors.
 * - First click opens the door and flies the camera smoothly INSIDE the room/office/garage/pad.
 * - Second click closes the door and glides the camera back OUTSIDE.
 */
export const InteractiveDoor: React.FC<InteractiveDoorProps> = ({ door }) => {
  const isOpen = useTowerStore((s) => Boolean(s.openDoors[door.id]));
  const lockdown = useTowerStore((s) => s.lockdown);
  const toggleDoor = useTowerStore((s) => s.toggleDoor);
  const [hovered, setHovered] = useState(false);

  const leftLeafRef = useRef<THREE.Group>(null);
  const rightLeafRef = useRef<THREE.Group>(null);
  const hingeRef = useRef<THREE.Group>(null);
  const progress = useRef(isOpen ? 1 : 0);

  const w = door.width ?? 1.6;
  const h = door.height ?? 2.6;
  const accent = lockdown && door.restricted ? '#ef4444' : door.accent ?? '#38bdf8';
  const rotY = door.axis === 'z' ? Math.PI / 2 : 0;
  const isSliding = door.style === 'sliding_glass' || door.style === 'blast' || door.style === 'freight';

  useFrame((_, delta) => {
    const target = isOpen ? 1 : 0;
    progress.current = THREE.MathUtils.lerp(progress.current, target, Math.min(1, delta * 7.5));
    const p = progress.current;

    if (isSliding) {
      const slide = p * (w * 0.46);
      if (leftLeafRef.current) leftLeafRef.current.position.x = -w * 0.25 - slide;
      if (rightLeafRef.current) rightLeafRef.current.position.x = w * 0.25 + slide;
    } else if (hingeRef.current) {
      hingeRef.current.rotation.y = (door.openDir ?? 1) * p * Math.PI * 0.56;
    }
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    toggleDoor(door);
  };

  const hazardTex = door.style === 'freight' ? getHazardStripeTexture() : null;

  return (
    <group
      position={door.position}
      rotation={[0, rotY, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Heavy anodized architectural frame */}
      <mesh position={[-w / 2 - 0.08, h / 2, 0]}>
        <boxGeometry args={[0.16, h + 0.16, 0.24]} />
        <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[w / 2 + 0.08, h / 2, 0]}>
        <boxGeometry args={[0.16, h + 0.16, 0.24]} />
        <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, h + 0.08, 0]}>
        <boxGeometry args={[w + 0.34, 0.18, 0.26]} />
        <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.28} />
      </mesh>

      {/* Glowing top status strip (turns bright on hover / open!) */}
      <mesh position={[0, h + 0.22, 0.12]}>
        <boxGeometry args={[w * 0.78, 0.1, 0.08]} />
        <meshStandardMaterial
          color={hovered || isOpen ? '#e0f2fe' : accent}
          emissive={hovered ? '#ffffff' : isOpen ? '#22c55e' : accent}
          emissiveIntensity={hovered ? 2.6 : isOpen ? 2.0 : 1.15}
          toneMapped={false}
        />
      </mesh>

      {/* Door threshold glow strip */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[w, 0.04, 0.32]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={hovered ? 1.4 : 0.45}
        />
      </mesh>

      {/* Door leaves */}
      {isSliding ? (
        <>
          <group ref={leftLeafRef} position={[-w * 0.25, h / 2, 0]}>
            <mesh>
              <boxGeometry args={[w * 0.49, h - 0.04, door.style === 'sliding_glass' ? 0.06 : 0.16]} />
              {door.style === 'sliding_glass' ? (
                <meshPhysicalMaterial
                  color={hovered ? '#bae6fd' : '#7dd3fc'}
                  transparent
                  opacity={hovered ? 0.52 : 0.34}
                  roughness={0.08}
                  metalness={0.45}
                />
              ) : (
                <meshStandardMaterial
                  color={door.style === 'freight' ? '#334155' : '#1e293b'}
                  metalness={0.84}
                  roughness={0.32}
                />
              )}
            </mesh>
            {hazardTex && (
              <mesh position={[0, -h * 0.36, 0.09]}>
                <planeGeometry args={[w * 0.46, 0.32]} />
                <meshStandardMaterial map={hazardTex} />
              </mesh>
            )}
            {/* Vertical edge handle */}
            <mesh position={[w * 0.18, -0.05, 0.1]}>
              <boxGeometry args={[0.05, 0.72, 0.06]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.8} />
            </mesh>
          </group>
          <group ref={rightLeafRef} position={[w * 0.25, h / 2, 0]}>
            <mesh>
              <boxGeometry args={[w * 0.49, h - 0.04, door.style === 'sliding_glass' ? 0.06 : 0.16]} />
              {door.style === 'sliding_glass' ? (
                <meshPhysicalMaterial
                  color={hovered ? '#bae6fd' : '#7dd3fc'}
                  transparent
                  opacity={hovered ? 0.52 : 0.34}
                  roughness={0.08}
                  metalness={0.45}
                />
              ) : (
                <meshStandardMaterial
                  color={door.style === 'freight' ? '#334155' : '#1e293b'}
                  metalness={0.84}
                  roughness={0.32}
                />
              )}
            </mesh>
            {hazardTex && (
              <mesh position={[0, -h * 0.36, 0.09]}>
                <planeGeometry args={[w * 0.46, 0.32]} />
                <meshStandardMaterial map={hazardTex} />
              </mesh>
            )}
            <mesh position={[-w * 0.18, -0.05, 0.1]}>
              <boxGeometry args={[0.05, 0.72, 0.06]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.8} />
            </mesh>
          </group>
        </>
      ) : (
        <group ref={hingeRef} position={[-w / 2, 0, 0]}>
          <group position={[w / 2, h / 2, 0]}>
            <mesh>
              <boxGeometry args={[w - 0.04, h - 0.04, door.style === 'glass' ? 0.06 : 0.11]} />
              {door.style === 'glass' ? (
                <meshPhysicalMaterial
                  color={hovered ? '#bae6fd' : '#93c5fd'}
                  transparent
                  opacity={hovered ? 0.5 : 0.3}
                  roughness={0.08}
                  metalness={0.45}
                />
              ) : door.style === 'wood' ? (
                <meshStandardMaterial color="#5c3d28" roughness={0.55} metalness={0.12} />
              ) : (
                <meshStandardMaterial color="#475569" roughness={0.62} metalness={0.45} />
              )}
            </mesh>
            {/* Vision window on stairwell door */}
            {door.style === 'stairwell' && (
              <mesh position={[0, 0.42, 0.06]}>
                <boxGeometry args={[0.36, 0.65, 0.02]} />
                <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={0.5} />
              </mesh>
            )}
            {/* Handle bar */}
            <mesh position={[w * 0.34, -0.08, 0.09]}>
              <boxGeometry args={[0.06, 0.58, 0.06]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>
        </group>
      )}

      {/* Subtle floating door nameplate & interactive hint when hovered or open */}
      {(hovered || isOpen) && (
        <Html position={[0, h + 0.65, 0]} center distanceFactor={28} style={{ pointerEvents: 'none' }}>
          <div className="px-2.5 py-1 rounded border border-cyan-400/70 bg-slate-950/90 text-cyan-100 whitespace-nowrap shadow-lg">
            <div className="text-[10px] font-display tracking-wider text-cyan-300 leading-tight">{door.label}</div>
            <div className="text-[9px] text-slate-300 leading-tight">
              {isOpen ? 'Click again → Close & Exit' : 'Click → Open & Enter'}
            </div>
          </div>
        </Html>
      )}

      {/* Always-visible minimal glowing placard above door frame for crisp discoverability */}
      {!hovered && !isOpen && (
        <mesh position={[0, h + 0.42, 0]}>
          <boxGeometry args={[Math.min(w, 1.55), 0.16, 0.04]} />
          <meshStandardMaterial color="#0b1728" emissive={accent} emissiveIntensity={0.35} />
        </mesh>
      )}
    </group>
  );
};
