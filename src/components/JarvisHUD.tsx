import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Building2,
  DoorOpen,
  Eye,
  Footprints,
  Layers,
  Moon,
  Plane,
  Search,
  ShieldAlert,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FLOOR_MANIFEST, getFloorDef } from '../data/floorManifest';
import { getZoneLabel } from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { ZoneId } from '../types/tower';
import { LiftSchematicPanel } from './LiftSchematicPanel';

const ZONE_FILTERS: Array<{ id: 'all' | ZoneId; label: string }> = [
  { id: 'all', label: 'All 96' },
  { id: 'basement', label: 'B3–B1' },
  { id: 'lobby', label: 'Lobby' },
  { id: 'corporate', label: 'Corp 2–25' },
  { id: 'tech', label: 'Dev/OS 26–43' },
  { id: 'data', label: 'Srv/Rep 44–55' },
  { id: 'research', label: 'R&D 56–75' },
  { id: 'executive', label: 'Exec 76–78' },
  { id: 'workshop', label: 'F79' },
  { id: 'penthouse', label: 'F80–81' },
  { id: 'avengers', label: 'F82–92' },
  { id: 'apex', label: 'F93' },
];

export const JarvisHUD: React.FC = () => {
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const cameraMode = useTowerStore((s) => s.cameraMode);
  const timeOfDay = useTowerStore((s) => s.timeOfDay);
  const signageMode = useTowerStore((s) => s.signageMode);
  const lockdown = useTowerStore((s) => s.lockdown);
  const cutawayAmount = useTowerStore((s) => s.cutawayAmount);
  const hudCollapsed = useTowerStore((s) => s.hudCollapsed);
  const audioEnabled = useTowerStore((s) => s.audioEnabled);
  const directoryOpen = useTowerStore((s) => s.directoryOpen);
  const liftPanelOpen = useTowerStore((s) => s.liftPanelOpen);
  const quinjetHovering = useTowerStore((s) => s.quinjetHovering);
  const activeRoomDoorId = useTowerStore((s) => s.activeRoomDoorId);
  const activeRoomLabel = useTowerStore((s) => s.activeRoomLabel);
  const openDoors = useTowerStore((s) => s.openDoors);
  const alerts = useTowerStore((s) => s.alerts);

  const setActiveFloor = useTowerStore((s) => s.setActiveFloor);
  const setCameraMode = useTowerStore((s) => s.setCameraMode);
  const setTimeOfDay = useTowerStore((s) => s.setTimeOfDay);
  const toggleSignageMode = useTowerStore((s) => s.toggleSignageMode);
  const toggleLockdown = useTowerStore((s) => s.toggleLockdown);
  const setCutawayAmount = useTowerStore((s) => s.setCutawayAmount);
  const setHudCollapsed = useTowerStore((s) => s.setHudCollapsed);
  const setAudioEnabled = useTowerStore((s) => s.setAudioEnabled);
  const setDirectoryOpen = useTowerStore((s) => s.setDirectoryOpen);
  const setLiftPanelOpen = useTowerStore((s) => s.setLiftPanelOpen);
  const toggleQuinjetHover = useTowerStore((s) => s.toggleQuinjetHover);
  const toggleDoor = useTowerStore((s) => s.toggleDoor);
  const exitCurrentRoom = useTowerStore((s) => s.exitCurrentRoom);
  const dismissAlert = useTowerStore((s) => s.dismissAlert);

  const [query, setQuery] = useState('');
  const [zone, setZone] = useState<'all' | ZoneId>('all');

  const currentFloorDef = getFloorDef(activeFloor);

  const filteredFloors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FLOOR_MANIFEST.slice()
      .reverse() // top-to-bottom like a real skyscraper directory!
      .filter((f) => {
        if (zone !== 'all' && f.zone !== zone) return false;
        if (!q) return true;
        return (
          f.code.toLowerCase().includes(q) ||
          f.title.toLowerCase().includes(q) ||
          f.department.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q) ||
          f.keywords.some((k) => k.includes(q))
        );
      });
  }, [query, zone]);

  if (hudCollapsed) {
    return (
      <button
        type="button"
        onClick={() => setHudCollapsed(false)}
        className="fixed top-3 left-3 z-40 jarvis-glass px-3 py-1.5 rounded-lg text-xs font-display tracking-widest text-cyan-200 hover:bg-cyan-500/20 cursor-pointer flex items-center gap-2"
      >
        <Building2 className="w-4 h-4 text-cyan-300" />
        J.A.R.V.I.S. HUD
      </button>
    );
  }

  return (
    <>
      {/* TOP BAR */}
      <header className="fixed top-2.5 left-3 right-3 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Brand & Current Floor Pill */}
        <div className="jarvis-glass rounded-xl px-3.5 py-2 flex items-center gap-3 pointer-events-auto">
          <div>
            <h1 className="font-display text-sm tracking-[0.22em] text-cyan-200 jarvis-glow-text leading-none">
              STARK TOWER
            </h1>
            <p className="text-[10px] text-cyan-300/80 tracking-wider uppercase leading-tight mt-0.5">
              {currentFloorDef.code} • {currentFloorDef.title}
            </p>
          </div>
          {activeRoomDoorId && (
            <button
              type="button"
              onClick={exitCurrentRoom}
              className="ml-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-100 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <DoorOpen className="w-3.5 h-3.5" />
              Exit {activeRoomLabel ?? 'Room'}
            </button>
          )}
        </div>

        {/* Center Quick Mode Controls */}
        <div className="jarvis-glass rounded-xl p-1 flex flex-wrap items-center gap-1 pointer-events-auto text-[11px]">
          <button
            type="button"
            onClick={() => setCameraMode('orbit')}
            className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
              cameraMode === 'orbit' ? 'bg-cyan-500/30 text-white' : 'text-cyan-200/80 hover:bg-cyan-500/15'
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Orbit
          </button>
          <button
            type="button"
            onClick={() => setCameraMode('cutaway')}
            className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
              cameraMode === 'cutaway' ? 'bg-cyan-500/30 text-white' : 'text-cyan-200/80 hover:bg-cyan-500/15'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Cutaway
          </button>
          <button
            type="button"
            onClick={() => setCameraMode('walk')}
            className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
              cameraMode === 'walk' ? 'bg-cyan-500/30 text-white' : 'text-cyan-200/80 hover:bg-cyan-500/15'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" /> Walk Floor
          </button>
          <div className="w-px h-5 bg-cyan-500/25 mx-0.5" />
          <button
            type="button"
            onClick={() => setTimeOfDay(timeOfDay === 'day' ? 'sunset' : timeOfDay === 'sunset' ? 'night' : 'day')}
            className="px-2 py-1.5 rounded-lg text-cyan-200 hover:bg-cyan-500/15 flex items-center gap-1 cursor-pointer"
            title="Cycle atmosphere lighting"
          >
            {timeOfDay === 'day' ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : timeOfDay === 'sunset' ? <Sunset className="w-3.5 h-3.5 text-orange-400" /> : <Moon className="w-3.5 h-3.5 text-sky-300" />}
            <span className="capitalize">{timeOfDay}</span>
          </button>
          <button
            type="button"
            onClick={toggleSignageMode}
            className="px-2 py-1.5 rounded-lg text-cyan-200 hover:bg-cyan-500/15 font-display text-[10px] tracking-wider cursor-pointer"
            title="Toggle STARK / Avengers emblem"
          >
            {signageMode === 'STARK' ? 'STARK' : 'AVENGERS A'}
          </button>
          <button
            type="button"
            onClick={toggleQuinjetHover}
            className={`px-2 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
              quinjetHovering ? 'bg-sky-500/30 text-white' : 'text-cyan-200 hover:bg-cyan-500/15'
            }`}
            title="Toggle Quinjet VTOL hover"
          >
            <Plane className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right Utility Controls */}
        <div className="jarvis-glass rounded-xl p-1 flex items-center gap-1 pointer-events-auto text-[11px]">
          <button
            type="button"
            onClick={() => setDirectoryOpen(!directoryOpen)}
            className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
              directoryOpen ? 'bg-cyan-500/30 text-white' : 'text-cyan-200 hover:bg-cyan-500/15'
            }`}
          >
            Floors
          </button>
          <button
            type="button"
            onClick={() => setLiftPanelOpen(!liftPanelOpen)}
            className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
              liftPanelOpen ? 'bg-cyan-500/30 text-white' : 'text-cyan-200 hover:bg-cyan-500/15'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" /> Lifts
          </button>
          <button
            type="button"
            onClick={toggleLockdown}
            className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer font-semibold ${
              lockdown
                ? 'bg-red-600/80 text-white animate-pulse'
                : 'text-red-300 hover:bg-red-500/20'
            }`}
            title="J.A.R.V.I.S. Emergency Lockdown"
          >
            <ShieldAlert className="w-3.5 h-3.5" /> Lockdown
          </button>
          <button
            type="button"
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="p-1.5 rounded-lg text-cyan-200 hover:bg-cyan-500/15 cursor-pointer"
            title="Toggle J.A.R.V.I.S. sound effects"
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
          </button>
          <button
            type="button"
            onClick={() => setHudCollapsed(true)}
            className="px-2 py-1.5 rounded-lg text-slate-300 hover:bg-cyan-500/15 cursor-pointer"
            title="Hide HUD for unobstructed 3D view"
          >
            Hide
          </button>
        </div>
      </header>

      {/* LEFT COLLAPSIBLE 96-FLOOR DIRECTORY + CURRENT FLOOR DOORS */}
      {directoryOpen && (
        <aside className="fixed left-3 top-16 bottom-14 w-72 jarvis-glass rounded-xl p-3 flex flex-col gap-2 z-30">
          <div className="flex items-center justify-between border-b border-cyan-400/20 pb-1.5">
            <span className="font-display text-[11px] tracking-widest text-cyan-200">
              DIRECTORY • B3–F93
            </span>
            <button
              type="button"
              onClick={() => setDirectoryOpen(false)}
              className="p-1 rounded hover:bg-cyan-500/20 text-cyan-300 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Search box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-cyan-400/70 absolute left-2.5 top-2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Search "Pool", "Workshop", "Web Dev"...'
              className="w-full bg-slate-950/70 border border-cyan-500/30 rounded-lg pl-8 pr-2 py-1.5 text-[11px] text-cyan-50 placeholder:text-slate-400 focus:outline-none focus:border-cyan-300"
            />
          </div>

          {/* Zone chips */}
          <div className="flex flex-wrap gap-1">
            {ZONE_FILTERS.map((zf) => (
              <button
                key={zf.id}
                type="button"
                onClick={() => setZone(zf.id)}
                className={`px-1.5 py-0.5 rounded text-[9px] cursor-pointer transition ${
                  zone === zf.id
                    ? 'bg-cyan-400/30 text-white border border-cyan-300/60'
                    : 'bg-slate-900/70 text-slate-300 border border-cyan-500/15 hover:border-cyan-400/40'
                }`}
              >
                {zf.label}
              </button>
            ))}
          </div>

          {/* Interactive Doors on Active Floor */}
          <div className="rounded-lg bg-slate-950/65 border border-cyan-500/25 p-2 space-y-1">
            <div className="text-[9px] font-display tracking-wider text-cyan-300 uppercase">
              {currentFloorDef.code} Doors (Click to Enter / Exit)
            </div>
            <div className="flex flex-wrap gap-1">
              {currentFloorDef.doors.map((door) => {
                const isOpen = Boolean(openDoors[door.id]);
                return (
                  <button
                    key={door.id}
                    type="button"
                    onClick={() => toggleDoor(door)}
                    className={`px-2 py-1 rounded text-[10px] flex items-center gap-1 cursor-pointer border ${
                      isOpen
                        ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-100'
                        : 'bg-slate-900 border-cyan-500/30 text-cyan-100 hover:bg-cyan-500/20'
                    }`}
                  >
                    <DoorOpen className="w-3 h-3" />
                    {door.label} {isOpen ? '(Exit)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Floor List */}
          <div className="flex-1 overflow-y-auto jarvis-scroll space-y-1 pr-1">
            {filteredFloors.map((f) => {
              const active = f.floor === activeFloor;
              return (
                <button
                  key={f.floor}
                  type="button"
                  onClick={() => setActiveFloor(f.floor, true)}
                  className={`w-full text-left px-2 py-1.5 rounded-lg border transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500/25 border-cyan-300/70 text-white'
                      : 'bg-slate-950/45 border-transparent hover:border-cyan-500/30 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[10px] text-cyan-300">{f.code}</span>
                    <span className="text-[9px] text-slate-400 truncate">{getZoneLabel(f.zone)}</span>
                  </div>
                  <div className="text-[11px] font-medium truncate">{f.title}</div>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* RIGHT COLLAPSIBLE LIVE LIFT SCHEMATIC */}
      {liftPanelOpen && <LiftSchematicPanel />}

      {/* J.A.R.V.I.S. ALERT TOASTS */}
      <div className="fixed bottom-14 right-3 z-40 flex flex-col gap-1.5 max-w-sm pointer-events-none">
        {alerts.map((a) => (
          <div
            key={a.id}
            className={`jarvis-glass rounded-lg px-3 py-2 text-[11px] pointer-events-auto border-l-4 ${
              a.tone === 'danger'
                ? 'border-l-red-500'
                : a.tone === 'warning'
                  ? 'border-l-amber-400'
                  : a.tone === 'success'
                    ? 'border-l-emerald-400'
                    : 'border-l-cyan-400'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[10px] tracking-wider text-cyan-200">{a.title}</span>
              <button
                type="button"
                onClick={() => dismissAlert(a.id)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <p className="text-slate-200 mt-0.5 leading-snug">{a.message}</p>
          </div>
        ))}
      </div>

      {/* BOTTOM SLIM CONTROL & X-RAY SLIDER BAR */}
      <footer className="fixed bottom-2.5 left-3 right-3 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="jarvis-glass rounded-xl px-3 py-1.5 flex items-center gap-3 pointer-events-auto text-[11px]">
          <span className="text-cyan-300 font-display text-[10px] tracking-wider">X-RAY / CUTAWAY</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={cutawayAmount}
            onChange={(e) => setCutawayAmount(Number(e.target.value))}
            className="w-28 accent-cyan-400 cursor-pointer"
          />
          <span className="text-slate-200 w-8 text-right">{Math.round(cutawayAmount * 100)}%</span>
        </div>

        <div className="jarvis-glass rounded-xl px-3 py-1.5 text-[10px] text-slate-200 hidden md:flex items-center gap-2.5">
          <span><strong className="text-cyan-300">Scroll:</strong> Zoom In/Out</span>
          <span>•</span>
          <span><strong className="text-cyan-300">Drag:</strong> 360° Orbit</span>
          <span>•</span>
          <span><strong className="text-cyan-300">Right-Drag:</strong> Pan</span>
          <span>•</span>
          <span><strong className="text-cyan-300">WASD:</strong> Move</span>
          <span>•</span>
          <span><strong className="text-cyan-300">Click Door:</strong> Open/Enter (2nd click exits)</span>
        </div>
      </footer>
    </>
  );
};
