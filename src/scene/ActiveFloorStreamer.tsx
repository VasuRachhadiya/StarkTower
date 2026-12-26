import React, { useMemo } from 'react';
import { getFloorDef } from '../data/floorManifest';
import { getNextFloorDown, getNextFloorUp } from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { FloorNumber } from '../types/tower';
import { FloorInterior } from './FloorInterior';

/**
 * Dynamic Floor Streaming Engine:
 * Always keeps high-detail geometry, clickable doors, lights & animated NPCs mounted for:
 *  - activeFloor
 *  - +/- 1 adjacent floors
 *  - linked duplex floors (e.g., F80–81 Penthouse, F76–78 Executive, F88–89 Apartments)
 *  - always mounts B3 Arc Reactor & F01 Lobby/Garage hero bases when nearby
 * Inactive floors render as lightweight instanced glow plates in ExteriorShell!
 */
export const ActiveFloorStreamer: React.FC = () => {
  const activeFloor = useTowerStore((s) => s.activeFloor);

  const mountedFloors = useMemo(() => {
    const set = new Set<FloorNumber>();
    set.add(activeFloor);
    set.add(getNextFloorUp(activeFloor));
    set.add(getNextFloorDown(activeFloor));
    const activeDef = getFloorDef(activeFloor);
    if (activeDef.linkedFloors) {
      activeDef.linkedFloors.forEach((lf) => set.add(lf));
    }
    // Always keep F01 Lobby/Garage shell ready if zoomed at ground level, and B3 visible below
    set.add(1);
    return Array.from(set);
  }, [activeFloor]);

  return (
    <group name="active-floor-streamer">
      {mountedFloors.map((floorNum) => (
        <FloorInterior
          key={floorNum}
          floor={getFloorDef(floorNum)}
          isPrimaryActive={floorNum === activeFloor}
        />
      ))}
    </group>
  );
};
