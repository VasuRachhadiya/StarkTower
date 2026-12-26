import React, { useMemo } from 'react';
import { getFloorFootprint, getFloorY } from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { FloorDef } from '../types/tower';
import { getSignageBannerTexture } from '../utils/textures';
import { InteractiveDoor } from './InteractiveDoor';
import { LivingNPCs } from './LivingNPCs';
import { AvengersInterior } from './interiors/AvengersBuilders';
import { CorporateInterior } from './interiors/CorporateBuilders';
import { ExecutiveInterior } from './interiors/ExecutiveBuilders';
import { LobbyGarageInterior } from './interiors/LobbyGarageBuilder';
import { ResearchInterior } from './interiors/ResearchBuilders';
import { SubLevelInterior } from './interiors/SubLevelBuilders';

interface FloorInteriorProps {
  floor: FloorDef;
  isPrimaryActive: boolean;
}

const renderArchetype = (floor: FloorDef) => {
  switch (floor.zone) {
    case 'basement':
      return <SubLevelInterior floor={floor} />;
    case 'lobby':
      return <LobbyGarageInterior />;
    case 'corporate':
    case 'tech':
    case 'data':
      return <CorporateInterior floor={floor} />;
    case 'research':
      return <ResearchInterior floor={floor} />;
    case 'executive':
    case 'workshop':
      return <ExecutiveInterior floor={floor} />;
    case 'penthouse':
    case 'avengers':
    case 'apex':
      return <AvengersInterior floor={floor} />;
  }
};

/**
 * Razor-sharp, properly grounded interior room shell:
 * - Floor finish top rests cleanly at y = +0.08 (strictly ABOVE structural slab top y = 0.00 -> ZERO burial/blur/Z-fighting!)
 * - Real structural corner steel columns, glass balcony railings, and flanking wall sections anchoring every door!
 * - Crisp canvas plaque sign showing Floor Code + Title (zero jittery HTML blur!)
 * - Balanced bright lighting so every single floor B3–F93 looks crisp & vivid!
 */
export const FloorInterior: React.FC<FloorInteriorProps> = ({ floor, isPrimaryActive }) => {
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const fy = getFloorY(floor.floor);
  const fp = getFloorFootprint(floor.floor);
  const hw = fp.width / 2;
  const hd = fp.depth / 2;

  const plaqueTex = useMemo(
    () => getSignageBannerTexture(`${floor.code} • ${floor.title.slice(0, 22).toUpperCase()}`, '#08182d', '#7dd3fc'),
    [floor.code, floor.title],
  );

  return (
    <group position={[0, fy, 0]} name={`floor-interior-${floor.code}`}>
      {/* === CLEAN UNBURIED FLOOR FINISH (y = 0.00 .. +0.08) === */}
      <mesh position={[fp.offsetX, 0.04, fp.offsetZ]} receiveShadow>
        <boxGeometry args={[fp.width - 0.5, 0.08, fp.depth - 0.5]} />
        <meshStandardMaterial color={floor.floorColor} roughness={0.58} metalness={0.18} />
      </mesh>

      {/* Perimeter low glass guardrail + structural steel corner columns */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}-${sz}`} position={[fp.offsetX + sx * (hw - 0.7), 1.72, fp.offsetZ + sz * (hd - 0.7)]}>
            <boxGeometry args={[0.55, 3.36, 0.55]} />
            <meshStandardMaterial color="#182232" metalness={0.85} roughness={0.3} />
          </mesh>
        )),
      )}
      {/* Low perimeter parapet sill */}
      <mesh position={[fp.offsetX, 0.52, fp.offsetZ + hd - 0.25]}>
        <boxGeometry args={[fp.width - 0.8, 0.9, 0.14]} />
        <meshPhysicalMaterial color="#93c5fd" transparent opacity={0.22} roughness={0.08} />
      </mesh>
      <mesh position={[fp.offsetX, 0.08, fp.offsetZ + hd - 0.2]}>
        <boxGeometry args={[fp.width - 0.8, 0.12, 0.16]} />
        <meshStandardMaterial color={floor.accentColor} emissive={floor.accentColor} emissiveIntensity={0.85} />
      </mesh>

      {/* Subtle architectural flanking wall wings behind doors so zero doors float in mid-air */}
      {floor.doors
        .filter((d) => d.style !== 'sliding_glass' && d.style !== 'stairwell')
        .map((d) => {
          const w = d.width ?? 1.6;
          const h = d.height ?? 2.6;
          const rotY = d.axis === 'z' ? Math.PI / 2 : 0;
          return (
            <group key={`wall-${d.id}`} position={d.position} rotation={[0, rotY, 0]}>
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * (w / 2 + 1.15), h / 2, 0]}>
                  <boxGeometry args={[2.0, h + 0.1, 0.16]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.35} roughness={0.62} />
                </mesh>
              ))}
            </group>
          );
        })}

      {/* Crisp Canvas Signage Plaque mounted above central lift core */}
      {isPrimaryActive && (
        <mesh position={[0, 3.02, 3.65]}>
          <planeGeometry args={[7.2, 0.86]} />
          <meshStandardMaterial map={plaqueTex} emissive="#0ea5e9" emissiveIntensity={0.25} />
        </mesh>
      )}

      {/* Bright, crisp interior ceiling light strips when ceiling not sliced away */}
      {cutawayAmount < 0.72 && (
        <group position={[fp.offsetX, 3.35, fp.offsetZ]}>
          {[-fp.width * 0.26, fp.width * 0.26].map((lx) => (
            <mesh key={lx} position={[lx, 0, fp.depth * 0.22]}>
              <boxGeometry args={[fp.width * 0.24, 0.06, 0.36]} />
              <meshStandardMaterial color="#f8fafc" emissive={floor.accentColor} emissiveIntensity={0.95} />
            </mesh>
          ))}
        </group>
      )}

      {/* Specialized Floor Props (offset slightly above floor finish y = 0.08) */}
      <group position={[0, 0.04, 0]}>{renderArchetype(floor)}</group>

      {/* Real Interactive Clickable Doors */}
      {floor.doors.map((door) => (
        <InteractiveDoor key={door.id} door={door} />
      ))}

      {/* Living Animated NPCs & Avengers Heroes */}
      <group position={[0, 0.08, 0]}>
        <LivingNPCs npcs={floor.npcs} />
      </group>

      {/* Crisp Balanced Room Lighting */}
      {isPrimaryActive && (
        <>
          <pointLight position={[fp.offsetX - fp.width * 0.22, 2.9, fp.offsetZ + fp.depth * 0.24]} color="#f8fafc" intensity={16} distance={42} />
          <pointLight position={[fp.offsetX + fp.width * 0.22, 2.9, fp.offsetZ + fp.depth * 0.24]} color={floor.accentColor} intensity={12} distance={38} />
        </>
      )}
    </group>
  );
};
