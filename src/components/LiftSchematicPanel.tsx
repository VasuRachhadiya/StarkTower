import React, { useState } from 'react';
import { ArrowUpDown, Lock, ShieldAlert, Users, X } from 'lucide-react';
import { formatFloorCode, getFloorY, LIFT_BANK_ORDER, LIFT_BANKS } from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { FloorNumber, LiftBankId } from '../types/tower';

const MIN_Y = getFloorY(-3);
const MAX_Y = getFloorY(93);
const SPAN_Y = MAX_Y - MIN_Y;

export const LiftSchematicPanel: React.FC = () => {
  const lifts = useTowerStore((s) => s.lifts);
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const lockdown = useTowerStore((s) => s.lockdown);
  const coulsonOverride = useTowerStore((s) => s.coulsonOverride);
  const ridingLift = useTowerStore((s) => s.ridingLift);
  const setLiftPanelOpen = useTowerStore((s) => s.setLiftPanelOpen);
  const commandLift = useTowerStore((s) => s.commandLift);
  const stopRiding = useTowerStore((s) => s.stopRiding);
  const toggleCoulsonOverride = useTowerStore((s) => s.toggleCoulsonOverride);
  const triggerCapacityEasterEgg = useTowerStore((s) => s.triggerCapacityEasterEgg);

  const [selectedBank, setSelectedBank] = useState<LiftBankId>('public');
  const [targetInput, setTargetInput] = useState<number>(activeFloor);

  const selectedDef = LIFT_BANKS[selectedBank];

  const handleGo = (boardUser: boolean) => {
    commandLift(selectedBank, targetInput as FloorNumber, 0, boardUser);
  };

  return (
    <aside className="fixed right-3 top-16 bottom-14 w-72 vera-glass rounded-xl p-3 flex flex-col gap-2.5 z-30 text-xs">
      <div className="flex items-center justify-between border-b border-cyan-400/20 pb-2">
        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="w-4 h-4 text-cyan-300" />
          <span className="font-display text-[11px] tracking-widest text-cyan-200">
            VERTICAL TRANSIT
          </span>
        </div>
        <button
          type="button"
          onClick={() => setLiftPanelOpen(false)}
          className="p-1 rounded hover:bg-cyan-500/20 text-cyan-300 cursor-pointer"
          aria-label="Close lift schematic"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Live 5-Shaft Vertical Schematic */}
      <div className="relative h-56 rounded-lg bg-slate-950/75 border border-cyan-500/25 p-2 flex justify-around items-end overflow-hidden">
        {/* Floor guide lines */}
        {[93, 80, 79, 55, 1, -3].map((f) => {
          const pct = ((getFloorY(f) - MIN_Y) / SPAN_Y) * 100;
          return (
            <div
              key={f}
              className="absolute left-0 right-0 border-t border-dashed border-cyan-500/15 pointer-events-none"
              style={{ bottom: `${pct}%` }}
            >
              <span className="text-[8px] text-cyan-400/60 pl-1">{formatFloorCode(f)}</span>
            </div>
          );
        })}

        {/* Active Floor Marker */}
        <div
          className="absolute left-0 right-0 h-0.5 bg-cyan-300/70 pointer-events-none"
          style={{ bottom: `${((getFloorY(activeFloor) - MIN_Y) / SPAN_Y) * 100}%` }}
        />

        {LIFT_BANK_ORDER.map((bankId) => {
          const def = LIFT_BANKS[bankId];
          const cars = lifts[bankId];
          const minPct = ((getFloorY(def.minFloor) - MIN_Y) / SPAN_Y) * 100;
          const maxPct = ((getFloorY(def.maxFloor) - MIN_Y) / SPAN_Y) * 100;
          const selected = selectedBank === bankId;
          return (
            <button
              key={bankId}
              type="button"
              onClick={() => {
                setSelectedBank(bankId);
                if (bankId === 'public' && targetInput > 55) setTargetInput(30);
                else if (bankId === 'restricted' && (targetInput < 55 || targetInput > 78)) setTargetInput(65);
                else if (bankId === 'express' && targetInput > 1 && targetInput < 79) setTargetInput(80);
                else if (bankId === 'security' && targetInput < 50) setTargetInput(93);
              }}
              className={`relative w-9 h-full rounded cursor-pointer transition ${
                selected ? 'bg-cyan-500/15 ring-1 ring-cyan-400/60' : 'hover:bg-slate-800/40'
              }`}
              title={def.name}
            >
              {/* Shaft range line */}
              <div
                className="absolute left-1/2 -translate-x-1/2 w-1 rounded-full opacity-55"
                style={{
                  bottom: `${minPct}%`,
                  height: `${Math.max(4, maxPct - minPct)}%`,
                  background: lockdown ? '#ef4444' : def.color,
                }}
              />
              {/* Live Car indicators */}
              {cars.map((car) => {
                const carPct = Math.max(0, Math.min(96, ((car.currentFloorY - MIN_Y) / SPAN_Y) * 100));
                return (
                  <div
                    key={car.carIndex}
                    className="absolute left-1/2 -translate-x-1/2 w-5 h-2.5 rounded-sm border border-white/60 shadow transition-all duration-100 flex items-center justify-center"
                    style={{
                      bottom: `${carPct}%`,
                      background: lockdown ? '#dc2626' : def.color,
                    }}
                  >
                    <span className="text-[7px] font-bold text-slate-950 leading-none">
                      {car.currentFloor < 0 ? `B${Math.abs(car.currentFloor)}` : car.currentFloor}
                    </span>
                  </div>
                );
              })}
              <span className="absolute -bottom-0.5 left-0 right-0 text-[7px] text-center text-slate-300 uppercase">
                {bankId.slice(0, 4)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Lift Bank Controls */}
      <div className="rounded-lg bg-slate-950/60 border border-cyan-500/20 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-cyan-200">{selectedDef.shortLabel}</span>
          <span className="text-[10px] text-slate-400">
            Car @ {formatFloorCode(lifts[selectedBank][0].currentFloor)}
          </span>
        </div>
        <p className="text-[10px] text-slate-300 leading-snug">{selectedDef.description}</p>

        {/* Destination selector (allow entering >55 on Public to test V.E.R.A. restriction) */}
        <div className="flex items-center gap-1.5">
          <label className="text-[10px] text-cyan-300 whitespace-nowrap">Dest Floor:</label>
          <select
            value={targetInput}
            onChange={(e) => setTargetInput(Number(e.target.value))}
            className="flex-1 bg-slate-900 border border-cyan-500/35 rounded px-2 py-1 text-[11px] text-cyan-100"
          >
            {[-3, -2, -1, ...Array.from({ length: 93 }, (_, i) => i + 1)].map((f) => (
              <option key={f} value={f}>
                {formatFloorCode(f)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => handleGo(false)}
            className="px-2 py-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-100 font-semibold cursor-pointer"
          >
            Call Car
          </button>
          <button
            type="button"
            onClick={() => handleGo(true)}
            className="px-2 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-100 font-semibold cursor-pointer"
          >
            Ride Inside
          </button>
        </div>

        {/* Capacity & Override Controls */}
        <div className="flex flex-col gap-1 pt-1 border-t border-cyan-500/15">
          <button
            type="button"
            onClick={() => triggerCapacityEasterEgg(selectedBank)}
            className="flex items-center justify-between px-2 py-1 rounded bg-slate-800/70 hover:bg-slate-700/70 text-slate-200 text-[10px] cursor-pointer"
            aria-label="Test lift max capacity alert"
          >
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3 text-amber-300" />
              Capacity: {lifts[selectedBank][0].passengers}/{selectedDef.maxCapacity}
            </span>
            <span className="text-amber-300">Overload Test</span>
          </button>
          <button
            type="button"
            onClick={toggleCoulsonOverride}
            className={`flex items-center justify-between px-2 py-1 rounded text-[10px] cursor-pointer border ${
              coulsonOverride
                ? 'bg-amber-500/25 border-amber-400/60 text-amber-100'
                : 'bg-slate-800/70 border-transparent text-slate-300 hover:bg-slate-700/70'
            }`}
          >
            <span className="flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Agent Coulson Override
            </span>
            <span>{coulsonOverride ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {ridingLift && (
        <div className="rounded-lg bg-cyan-500/20 border border-cyan-300/60 p-2 text-[10px] text-cyan-100 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 animate-bounce text-cyan-300" />
            Riding {LIFT_BANKS[ridingLift.bankId].shortLabel} → {formatFloorCode(ridingLift.targetFloor)}
          </span>
          <button
            type="button"
            onClick={stopRiding}
            className="px-1.5 py-0.5 rounded bg-slate-900/80 hover:bg-slate-800 text-cyan-200 cursor-pointer"
          >
            Exit
          </button>
        </div>
      )}

      {lockdown && (
        <div className="rounded-lg bg-red-950/80 border border-red-500 p-2 text-[10px] text-red-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
          LOCKDOWN ENGAGED — All shafts sealed.
        </div>
      )}
    </aside>
  );
};
