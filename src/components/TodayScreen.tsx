import React, { useState } from 'react';
import { Check, Plus, ArrowRight } from 'lucide-react';
import { DailyLog, UserSettings } from '../types';
import { MEALS } from '../data/presets';
import { getDailyTotals } from '../store/useSteelCutStore';

interface TodayScreenProps {
  todayLog: DailyLog;
  settings: UserSettings;
  streak: number;
  nextWorkoutType: 'A' | 'B';
  onUpdateToday: (updater: (prev: DailyLog) => DailyLog) => void;
  onStartWorkout: () => void;
}

export const TodayScreen: React.FC<TodayScreenProps> = ({
  todayLog,
  settings,
  streak,
  nextWorkoutType,
  onUpdateToday,
  onStartWorkout
}) => {
  const [showStepInput, setShowStepInput] = useState(false);
  const [manualSteps, setManualSteps] = useState('');

  const { calories, protein, effectiveStepTarget } = getDailyTotals(todayLog, settings);
  const remainingKcal = Math.max(0, settings.dailyCalorieTarget - calories);
  const dayLockedIn =
    todayLog.meal1Done &&
    todayLog.meal2Done &&
    todayLog.meal3Done &&
    todayLog.steps >= effectiveStepTarget;

  const june1 = new Date('2027-06-01T00:00:00');
  const daysToJune = Math.max(0, Math.ceil((june1.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

  const kPct = Math.min(1, calories / Math.max(1, settings.dailyCalorieTarget));
  const pPct = Math.min(1, protein / Math.max(1, settings.dailyProteinTarget));
  const sPct = Math.min(1, todayLog.steps / Math.max(1, effectiveStepTarget));

  const r1 = 96;
  const c1 = Math.PI * r1;
  const r2 = 76;
  const c2 = Math.PI * r2;
  const r3 = 56;
  const c3 = Math.PI * r3;

  const isGymDay = settings.gymDays.includes(new Date().getDay());

  const toggleMeal = (key: 'meal1Done' | 'meal2Done' | 'meal3Done') => {
    onUpdateToday((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const addSteps = (amount: number) => {
    onUpdateToday((prev) => ({ ...prev, steps: Math.max(0, prev.steps + amount) }));
  };

  const handleManualStepsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(manualSteps, 10);
    if (!Number.isNaN(val) && val >= 0) {
      onUpdateToday((prev) => ({ ...prev, steps: val }));
    }
    setManualSteps('');
    setShowStepInput(false);
  };

  return (
    <div className="flex flex-col h-full px-4 pt-4 pb-3 select-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-1 pb-1">
        <div>
          <span className="text-base font-bold tracking-tight text-[#f4f4f2]">SteelCut</span>
          <span className="ml-2 text-[11px] text-[#8a8f98] tabular-nums">
            {daysToJune}d to June 1
          </span>
        </div>
        <span
          className={`text-xs font-semibold tabular-nums px-2.5 py-0.5 rounded-full ${
            dayLockedIn
              ? 'bg-[#f4f4f2] text-[#141517]'
              : 'text-[#e63946]'
          }`}
        >
          {dayLockedIn ? 'Day Locked In' : `${streak}-day streak`}
        </span>
      </div>

      {/* Concentric Half-Arc Gauge */}
      <div className="flex flex-col items-center pt-1 pb-2">
        <svg width="240" height="132" viewBox="0 0 232 128" className="overflow-visible">
          <path d="M 20 115 A 96 96 0 0 1 212 115" fill="none" stroke="#26282c" strokeWidth="10" strokeLinecap="round" />
          <path d="M 40 115 A 76 76 0 0 1 192 115" fill="none" stroke="#26282c" strokeWidth="10" strokeLinecap="round" />
          <path d="M 60 115 A 56 56 0 0 1 172 115" fill="none" stroke="#26282c" strokeWidth="10" strokeLinecap="round" />

          <path
            d="M 20 115 A 96 96 0 0 1 212 115"
            fill="none"
            stroke="#f4f4f2"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={c1}
            strokeDashoffset={c1 * (1 - kPct)}
            className="transition-all duration-300"
          />
          <path
            d="M 40 115 A 76 76 0 0 1 192 115"
            fill="none"
            stroke="#e63946"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={c2}
            strokeDashoffset={c2 * (1 - pPct)}
            className="transition-all duration-300"
          />
          <path
            d="M 60 115 A 56 56 0 0 1 172 115"
            fill="none"
            stroke="#8a8f98"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={c3}
            strokeDashoffset={c3 * (1 - sPct)}
            className="transition-all duration-300"
          />

          <text x="116" y="99" textAnchor="middle" fill="#f4f4f2" fontSize="26" fontWeight="800" className="tabular-nums">
            {remainingKcal.toLocaleString()}
          </text>
          <text x="116" y="116" textAnchor="middle" fill="#8a8f98" fontSize="11" fontWeight="500">
            kcal left
          </text>
        </svg>

        <div className="w-full grid grid-cols-3 text-center text-xs tabular-nums pt-1 text-[#9ca3af]">
          <div>
            <span className="text-[#f4f4f2]">●</span> {calories.toLocaleString()} / {settings.dailyCalorieTarget.toLocaleString()}
          </div>
          <div>
            <span className="text-[#e63946]">●</span> {protein} / {settings.dailyProteinTarget}g
          </div>
          <div>
            <span className="text-[#8a8f98]">●</span> {(todayLog.steps / 1000).toFixed(1)}k / {(effectiveStepTarget / 1000).toFixed(0)}k
          </div>
        </div>
      </div>

      {/* 2x2 Tactile Cockpit Tiles */}
      <div className="flex-1 grid grid-cols-2 gap-2.5 py-2 min-h-[240px]">
        {MEALS.map((meal) => {
          const done = todayLog[meal.key];
          return (
            <button
              key={meal.key}
              type="button"
              onClick={() => toggleMeal(meal.key)}
              className={`rounded-2xl p-4 text-left flex flex-col justify-between transition-all active:scale-[0.98] cursor-pointer ${
                done
                  ? 'bg-[#f4f4f2] text-[#141517] border border-[#f4f4f2]'
                  : 'bg-[#1e2024] text-[#f4f4f2] border border-[#2a2d33]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-medium opacity-70">
                <span>{meal.slot}</span>
                {done ? <Check className="w-4 h-4 stroke-[2.5]" /> : <span>Tap</span>}
              </div>
              <div>
                <div className="text-base font-bold leading-tight">{meal.name}</div>
                <div className="text-xs opacity-70 mt-1 tabular-nums">
                  {meal.kcal} kcal · {meal.protein}g
                </div>
              </div>
            </button>
          );
        })}

        {/* Steps Tile */}
        <div className="rounded-2xl p-4 flex flex-col justify-between bg-[#1e2024] text-[#f4f4f2] border border-[#2a2d33]">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#e63946]">Steps</span>
            <button
              type="button"
              onClick={() => setShowStepInput((v) => !v)}
              className="text-[#8a8f98] hover:text-[#f4f4f2] cursor-pointer"
            >
              {showStepInput ? 'Cancel' : 'Edit'}
            </button>
          </div>

          {showStepInput ? (
            <form onSubmit={handleManualStepsSubmit} className="space-y-1.5">
              <input
                type="number"
                inputMode="numeric"
                value={manualSteps}
                onChange={(e) => setManualSteps(e.target.value)}
                placeholder={String(todayLog.steps)}
                className="w-full rounded-lg bg-[#141517] border border-[#343840] px-2.5 py-1.5 text-sm text-[#f4f4f2] outline-none focus:border-[#e63946]"
                autoFocus
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#f4f4f2] text-[#141517] py-1 text-xs font-bold cursor-pointer"
              >
                Save
              </button>
            </form>
          ) : (
            <>
              <div>
                <div className="text-xl font-extrabold tabular-nums leading-tight">
                  {todayLog.steps.toLocaleString()}
                </div>
                <div className="text-xs text-[#8a8f98] tabular-nums">
                  Goal {effectiveStepTarget.toLocaleString()}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-2">
                <button
                  type="button"
                  onClick={() => addSteps(1000)}
                  className="py-1.5 rounded-lg bg-[#141517] border border-[#2e3239] text-xs font-semibold text-[#f4f4f2] active:scale-95 cursor-pointer flex items-center justify-center gap-0.5"
                >
                  <Plus className="w-3 h-3 text-[#e63946]" /> 1k
                </button>
                <button
                  type="button"
                  onClick={() => addSteps(2500)}
                  className="py-1.5 rounded-lg bg-[#141517] border border-[#2e3239] text-xs font-semibold text-[#f4f4f2] active:scale-95 cursor-pointer flex items-center justify-center gap-0.5"
                >
                  <Plus className="w-3 h-3 text-[#e63946]" /> 2.5k
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Action Row */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => onUpdateToday((prev) => ({ ...prev, inclineWalkDone: !prev.inclineWalkDone }))}
          className={`min-h-[48px] px-3 rounded-xl text-xs font-semibold transition active:scale-[0.98] cursor-pointer ${
            todayLog.inclineWalkDone
              ? 'bg-[#e63946] text-white border border-[#e63946]'
              : 'bg-[#1e2024] text-[#f4f4f2] border border-[#2a2d33]'
          }`}
        >
          {todayLog.inclineWalkDone ? 'Incline Done (-2k)' : 'Incline Walk (-2k)'}
        </button>

        <button
          type="button"
          onClick={onStartWorkout}
          className="min-h-[48px] px-3 rounded-xl text-xs font-semibold bg-[#1e2024] text-[#f4f4f2] border border-[#2a2d33] flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
        >
          <span>{isGymDay ? `Workout ${nextWorkoutType}` : `Rest Day (or ${nextWorkoutType})`}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
