import React from 'react';
import { Html } from '@react-three/drei';
import { getFloorFootprint, getFloorY } from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { FloorDef } from '../types/tower';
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

export const FloorInterior: React.FC<FloorInteriorProps> = ({ floor, isPrimaryActive }) => {
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const fy = getFloorY(floor.floor);
  const fp = getFloorFootprint(floor.floor);

  return (
    <group position={[0, fy, 0]} name={`floor-interior-${floor.code}`}>
      {/* Floor Slab Top Finish (offset slightly above slab/plaza for zero Z-fighting) */}
      <mesh position={[fp.offsetX, floor.floor === 1 ? 0.14 : 0.05, fp.offsetZ]} receiveShadow>
        <boxGeometry args={[fp.width - 0.6, 0.1, fp.depth - 0.6]} />
        <meshStandardMaterial color={floor.floorColor} roughness={0.62} metalness={0.22} />
      </mesh>

      {/* Ceiling light strips (hidden when cutaway > 0.65 so overhead inspection is crystal clear!) */}
      {cutawayAmount < 0.72 && (
        <group position={[fp.offsetX, 3.35, fp.offsetZ]}>
          {[-fp.width * 0.25, fp.width * 0.25].map((lx) => (
            <mesh key={lx} position={[lx, 0, fp.depth * 0.22]}>
              <boxGeometry args={[fp.width * 0.28, 0.08, 0.42]} />
              <meshStandardMaterial
                color="#f8fafc"
                emissive={floor.accentColor}
                emissiveIntensity={1.1}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Perimeter floor department glow trim */}
      <mesh position={[fp.offsetX, 0.08, fp.offsetZ + fp.depth / 2 - 0.2]}>
        <boxGeometry args={[fp.width - 0.8, 0.14, 0.14]} />
        <meshStandardMaterial color={floor.accentColor} emissive={floor.accentColor} emissiveIntensity={1.4} toneMapped={false} />
      </mesh>

      {/* Specialized High-Detail Interior Props */}
      {renderArchetype(floor)}

      {/* Real Clickable Doors (1st click = open & fly inside, 2nd click = close & fly outside!) */}
      {floor.doors.map((door) => (
        <InteractiveDoor key={door.id} door={door} />
      ))}

      {/* Animated Floor-Specific NPCs & Avengers Heroes */}
      <LivingNPCs npcs={floor.npcs} />

      {/* Subtle Floating Floor Header Tag on Primary Active Floor */}
      {isPrimaryActive && (
        <pointLight
          position={[fp.offsetX, 2.8, fp.offsetZ + fp.depth * 0.25]}
          color={floor.accentColor}
          intensity={14}
          distance={34}
        />
      )}
      {isPrimaryActive && (
        <Html
          position={[fp.offsetX - fp.width * 0.42, 3.15, fp.offsetZ + fp.depth * 0.42]}
          distanceFactor={45}
          style={{ pointerEvents: 'none' }}
        >
          <div className="px-2 py-0.5 rounded bg-slate-950/85 border border-cyan-400/50 text-[10px] whitespace-nowrap">
            <span className="font-display text-cyan-300 mr-1.5">{floor.code}</span>
            <span className="text-slate-100">{floor.title}</span>
          </div>
        </Html>
      )}
    </group>
  );
};
