import React from 'react';
import { ArrowDown, ArrowUp, DoorOpen, X } from 'lucide-react';
import { formatFloorCode, LIFT_BANKS } from '../data/towerGeometry';
import { useTowerStore } from '../store/useTowerStore';
import type { FloorNumber } from '../types/tower';

/**
 * Interactive In-Cab Elevator Keypad shown whenever the user rides inside a lift!
 * Displays crisp ticking floor readout, quick destination buttons, and Step Out exit control.
 */
export const LiftCabinOverlay: React.FC = () => {
  const ridingLift = useTowerStore((s) => s.ridingLift);
  const lifts = useTowerStore((s) => s.lifts);
  const commandLift = useTowerStore((s) => s.commandLift);
  const stopRiding = useTowerStore((s) => s.stopRiding);
  const focusFloor = useTowerStore((s) => s.focusFloor);

  if (!ridingLift) return null;

  const bank = LIFT_BANKS[ridingLift.bankId];
  const car = lifts[ridingLift.bankId]?.[ridingLift.carIndex];
  if (!car) return null;

  const quickFloors: FloorNumber[] =
    ridingLift.bankId === 'public'
      ? [1, 10, 20, 30, 40, 50, 55]
      : ridingLift.bankId === 'restricted'
        ? [55, 58, 64, 70, 75, 77, 78]
        : ridingLift.bankId === 'express'
          ? [1, 79, 80, 82, 88, 90, 93]
          : ridingLift.bankId === 'freight'
            ? [-3, -2, -1, 1, 44, 79, 92]
            : [50, 60, 70, 79, 80, 88, 93];

  const handleStepOut = () => {
    const f = car.currentFloor;
    stopRiding();
    focusFloor(f, 'overview');
  };

  return (
    <div
      role="region"
      aria-label="In-cab elevator controls"
      className="fixed bottom-14 left-1/2 -translate-x-1/2 z-40 vera-glass rounded-2xl p-3.5 text-cyan-50 flex flex-col gap-2.5 min-w-[280px] shadow-2xl"
    >
      <div className="flex items-center justify-between gap-4 border-b border-cyan-400/25 pb-2">
        <div className="flex items-center gap-2">
          <div className="px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-400/70 font-display text-lg text-cyan-300 leading-none min-w-[62px] text-center">
            {formatFloorCode(car.currentFloor)}
          </div>
          <div>
            <div className="text-[11px] font-display tracking-wider text-cyan-200">{bank.shortLabel}</div>
            <div className="text-[10px] text-slate-300 flex items-center gap-1">
              {car.moving ? (
                <>
                  {car.direction > 0 ? (
                    <ArrowUp className="w-3 h-3 text-emerald-300 animate-bounce" />
                  ) : (
                    <ArrowDown className="w-3 h-3 text-amber-300 animate-bounce" />
                  )}
                  Moving → {formatFloorCode(ridingLift.targetFloor)}
                </>
              ) : (
                <span className="text-emerald-300">Doors Open • Docked</span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleStepOut}
          aria-label="Step out of elevator"
          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/70 text-emerald-50 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <DoorOpen className="w-3.5 h-3.5" />
          Step Out
        </button>
      </div>

      {/* Tactile In-Cab Floor Keypad */}
      <div className="flex flex-wrap gap-1.5 justify-center">
        {quickFloors.map((f) => {
          const isCurrent = car.currentFloor === f && !car.moving;
          const isTarget = ridingLift.targetFloor === f && car.moving;
          return (
            <button
              key={f}
              type="button"
              onClick={() => commandLift(ridingLift.bankId, f, ridingLift.carIndex, true)}
              className={`px-2.5 py-1 rounded-md font-display text-[11px] border cursor-pointer transition ${
                isCurrent
                  ? 'bg-emerald-500/30 border-emerald-300 text-white'
                  : isTarget
                    ? 'bg-amber-500/30 border-amber-300 text-amber-50'
                    : 'bg-slate-900 hover:bg-cyan-900/70 border-cyan-500/40 text-cyan-100'
              }`}
            >
              {formatFloorCode(f)}
            </button>
          );
        })}
        <button
          type="button"
          onClick={stopRiding}
          aria-label="Close elevator keypad"
          className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
