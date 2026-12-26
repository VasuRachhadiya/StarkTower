import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { buildFloorPlanPoints, getFloorFootprint, getFloorY } from '../data/towerGeometry';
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
 * Huge, crystal-clear, HALF-OVAL shaped interior floorplate (NO square edges, NO blur!):
 * - Floor slab matches exact `buildFloorPlanPoints(fp)` curve!
 * - Finish top rests cleanly at `y = +0.08` strictly ABOVE structural slab `y = 0.00`!
 * - Full-size flanking walls frame every door; crisp canvas plaque above core!
 */
export const FloorInterior: React.FC<FloorInteriorProps> = ({ floor, isPrimaryActive }) => {
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const fy = getFloorY(floor.floor);
  const fp = getFloorFootprint(floor.floor);

  const floorGeo = useMemo(() => {
    const pts = buildFloorPlanPoints(fp, 24);
    const s = new THREE.Shape();
    pts.forEach(([x, z], i) => {
      if (i === 0) s.moveTo(x * 0.99, -z * 0.99);
      else s.lineTo(x * 0.99, -z * 0.99);
    });
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false, curveSegments: 24 });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [fp]);

  useEffect(() => () => floorGeo.dispose(), [floorGeo]);

  const plaqueTex = useMemo(
    () => getSignageBannerTexture(`${floor.code} • ${floor.title.slice(0, 22).toUpperCase()}`, '#07162a', '#7dd3fc'),
    [floor.code, floor.title],
  );

  // Subtle curved perimeter structural columns along the half-oval arc
  const perimeterColumns = useMemo(() => {
    const pts = buildFloorPlanPoints(fp, 10);
    return pts.filter((_, i) => i % 2 === 0);
  }, [fp]);

  return (
    <group position={[0, fy, 0]} name={`floor-interior-${floor.code}`}>
      {/* === REAL HALF-OVAL / METLIFE-OVAL FLOOR FINISH (y = 0.00 .. +0.08) === */}
      <mesh geometry={floorGeo} position={[fp.offsetX, 0, fp.offsetZ]} receiveShadow>
        <meshStandardMaterial color={floor.floorColor} roughness={0.62} metalness={0.18} />
      </mesh>

      {/* Structural steel columns tracing the curved perimeter */}
      {perimeterColumns.map(([cx, cz], i) => (
        <mesh key={i} position={[fp.offsetX + cx * 0.96, 2.25, fp.offsetZ + cz * 0.96]}>
          <cylinderGeometry args={[0.38, 0.38, 4.4, 8]} />
          <meshStandardMaterial color="#182334" metalness={0.85} roughness={0.3} />
        </mesh>
      ))}

      {/* Architectural flanking walls anchoring every non-stairwell door solidly to the floor */}
      {floor.doors
        .filter((d) => d.style !== 'sliding_glass' && d.style !== 'stairwell')
        .map((d) => {
          const w = d.width ?? 1.6;
          const h = d.height ?? 2.8;
          const rotY = d.axis === 'z' ? Math.PI / 2 : 0;
          return (
            <group key={`wall-${d.id}`} position={d.position} rotation={[0, rotY, 0]}>
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * (w / 2 + 1.4), h / 2 + 0.08, 0]}>
                  <boxGeometry args={[2.5, h, 0.18]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.35} roughness={0.62} />
                </mesh>
              ))}
            </group>
          );
        })}

      {/* Crisp Canvas Floor Plaque mounted above central lift core */}
      {isPrimaryActive && (
        <mesh position={[0, 3.95, 4.75]}>
          <planeGeometry args={[9.2, 1.05]} />
          <meshStandardMaterial map={plaqueTex} emissive="#0ea5e9" emissiveIntensity={0.28} />
        </mesh>
      )}

      {/* Bright ceiling strip fixtures (hidden when cutaway > 0.72 for crisp top-down view) */}
      {cutawayAmount < 0.72 && (
        <group position={[fp.offsetX, 4.32, fp.offsetZ]}>
          {[-fp.width * 0.25, fp.width * 0.25].map((lx) => (
            <mesh key={lx} position={[lx, 0, fp.depth * 0.2]}>
              <boxGeometry args={[fp.width * 0.22, 0.08, 0.42]} />
              <meshStandardMaterial color="#f8fafc" emissive={floor.accentColor} emissiveIntensity={0.9} />
            </mesh>
          ))}
        </group>
      )}

      {/* Spacious Interior Furniture & Hero Props (scaled comfortably for huge 4.6m-high floors!) */}
      <group position={[0, 0.08, 0]} scale={[1.18, 1.12, 1.18]}>
        {renderArchetype(floor)}
      </group>

      {/* Real Clickable Doors */}
      {floor.doors.map((door) => (
        <InteractiveDoor key={door.id} door={door} />
      ))}

      {/* Living Animated NPCs & Avengers Heroes */}
      <group position={[0, 0.08, 0]}>
        <LivingNPCs npcs={floor.npcs} />
      </group>

      {/* Balanced bright lighting so every room feels crisp, airy & vivid */}
      {isPrimaryActive && (
        <>
          <pointLight position={[fp.offsetX - fp.width * 0.22, 3.9, fp.offsetZ + fp.depth * 0.22]} color="#f8fafc" intensity={22} distance={56} />
          <pointLight position={[fp.offsetX + fp.width * 0.22, 3.9, fp.offsetZ + fp.depth * 0.22]} color={floor.accentColor} intensity={16} distance={52} />
        </>
      )}
    </group>
  );
};
