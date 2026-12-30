import React, { useState, useEffect } from 'react';
import { Check, Timer, Award } from 'lucide-react';
import { DailyLog, WorkoutExerciseLog, WorkoutLog } from '../types';
import { createEmptyWorkoutExercises } from '../data/presets';
import { getTodayKey, playBeep } from '../utils/sound';

interface GymScreenProps {
  workouts: WorkoutLog[];
  nextWorkoutType: 'A' | 'B';
  todayLog: DailyLog;
  onSaveWorkout: (workout: WorkoutLog) => void;
  onToggleIncline: () => void;
}

export const GymScreen: React.FC<GymScreenProps> = ({
  workouts,
  nextWorkoutType,
  todayLog,
  onSaveWorkout,
  onToggleIncline
}) => {
  const todayKey = getTodayKey();
  const existingToday = workouts.find((w) => w.date === todayKey);

  const [workoutType, setWorkoutType] = useState<'A' | 'B'>(existingToday?.type ?? nextWorkoutType);
  const [exercises, setExercises] = useState<WorkoutExerciseLog[]>(() => {
    if (existingToday) return existingToday.exercises;
    const lastSame = workouts.find((w) => w.type === (existingToday?.type ?? nextWorkoutType));
    return createEmptyWorkoutExercises(existingToday?.type ?? nextWorkoutType, lastSame?.exercises);
  });

  const [restSeconds, setRestSeconds] = useState<number>(0);

  useEffect(() => {
    if (restSeconds <= 0) return;
    const id = window.setInterval(() => {
      setRestSeconds((prev) => {
        if (prev <= 1) {
          playBeep(780, 260);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restSeconds]);

  const switchType = (type: 'A' | 'B') => {
    setWorkoutType(type);
    const lastSame = workouts.find((w) => w.type === type);
    setExercises(createEmptyWorkoutExercises(type, lastSame?.exercises));
  };

  const persist = (nextExercises: WorkoutExerciseLog[]) => {
    setExercises(nextExercises);
    onSaveWorkout({
      id: existingToday?.id ?? `w-${todayKey}-${workoutType}`,
      date: todayKey,
      type: workoutType,
      exercises: nextExercises
    });
  };

  const updateSet = (
    exIdx: number,
    setIdx: number,
    patch: Partial<{ weightKg: number; reps: number; completed: boolean }>
  ) => {
    const next = exercises.map((ex, i) =>
      i !== exIdx
        ? ex
        : {
            ...ex,
            sets: ex.sets.map((s, j) => (j !== setIdx ? s : { ...s, ...patch }))
          }
    );
    if (patch.completed) {
      setRestSeconds(90);
    }
    persist(next);
  };

  const restMins = Math.floor(restSeconds / 60);
  const restSecs = String(restSeconds % 60).padStart(2, '0');

  return (
    <div className="flex flex-col h-full px-4 pt-4 pb-3 overflow-y-auto space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Workout {workoutType}</h1>
          <p className="text-xs text-[#8a8f98]">3×/week · 45 min full-body</p>
        </div>
        <div className="inline-flex rounded-xl p-0.5 bg-[#1e2024] border border-[#2a2d33] text-xs font-semibold">
          <button
            type="button"
            onClick={() => switchType('A')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              workoutType === 'A' ? 'bg-[#f4f4f2] text-[#141517]' : 'text-[#8a8f98]'
            }`}
          >
            Split A
          </button>
          <button
            type="button"
            onClick={() => switchType('B')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              workoutType === 'B' ? 'bg-[#f4f4f2] text-[#141517]' : 'text-[#8a8f98]'
            }`}
          >
            Split B
          </button>
        </div>
      </div>

      {/* 90-Second Rest Timer Bar */}
      {restSeconds > 0 && (
        <div className="rounded-2xl p-3.5 bg-[#e63946] text-white flex items-center justify-between sticky top-0 z-10 shadow-lg">
          <div className="flex items-center gap-2 text-sm font-bold tabular-nums">
            <Timer className="w-4 h-4" />
            Rest · {restMins}:{restSecs}
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRestSeconds((s) => s + 15)}
              className="px-2.5 py-1 rounded-lg bg-white/20 cursor-pointer"
            >
              +15s
            </button>
            <button
              type="button"
              onClick={() => setRestSeconds(0)}
              className="px-2.5 py-1 rounded-lg bg-black/20 cursor-pointer"
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* Exercises */}
      {exercises.map((ex, exIdx) => {
        const readyToProgress = ex.sets.every((s) => s.completed && s.reps >= 12);
        return (
          <div key={ex.name} className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold">{ex.name}</div>
              <span className="text-xs text-[#8a8f98] tabular-nums">{ex.targetReps}</span>
            </div>

            {readyToProgress && (
              <div className="rounded-xl px-3 py-2 bg-[#f4f4f2] text-[#141517] text-xs font-semibold flex items-center gap-2">
                <Award className="w-4 h-4 text-[#e63946] shrink-0" />
                Ready to increase weight next session!
              </div>
            )}

            <div className="space-y-2">
              {ex.sets.map((s, setIdx) => (
                <div key={setIdx} className="grid grid-cols-12 gap-2 items-center">
                  <span className="col-span-2 text-xs text-[#8a8f98] font-medium">Set {setIdx + 1}</span>
                  <div className="col-span-4 relative">
                    <input
                      type="number"
                      inputMode="decimal"
                      value={s.weightKg}
                      onChange={(e) => updateSet(exIdx, setIdx, { weightKg: parseFloat(e.target.value) || 0 })}
                      className="w-full min-h-[40px] rounded-xl bg-[#141517] border border-[#2e3239] px-2.5 pr-7 text-xs font-semibold text-[#f4f4f2] tabular-nums outline-none focus:border-[#e63946]"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#8a8f98]">kg</span>
                  </div>
                  <div className="col-span-4 relative">
                    <input
                      type="number"
                      inputMode="numeric"
                      value={s.reps}
                      onChange={(e) => updateSet(exIdx, setIdx, { reps: parseInt(e.target.value, 10) || 0 })}
                      className="w-full min-h-[40px] rounded-xl bg-[#141517] border border-[#2e3239] px-2.5 pr-9 text-xs font-semibold text-[#f4f4f2] tabular-nums outline-none focus:border-[#e63946]"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#8a8f98]">reps</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSet(exIdx, setIdx, { completed: !s.completed })}
                    className={`col-span-2 min-h-[40px] rounded-xl flex items-center justify-center cursor-pointer transition ${
                      s.completed
                        ? 'bg-[#f4f4f2] text-[#141517]'
                        : 'bg-[#141517] border border-[#2e3239] text-[#6c7078]'
                    }`}
                    aria-label="Complete set"
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Post-Workout Incline Walk */}
      <button
        type="button"
        onClick={onToggleIncline}
        className={`w-full rounded-2xl p-4 flex items-center justify-between text-left transition cursor-pointer ${
          todayLog.inclineWalkDone
            ? 'bg-[#f4f4f2] text-[#141517]'
            : 'bg-[#1e2024] text-[#f4f4f2] border border-[#2a2d33]'
        }`}
      >
        <div>
          <div className="text-sm font-bold">20-min Incline Walk</div>
          <div className="text-xs opacity-70">10–12% incline, 4.5–5 km/h · Credits -2,000 steps</div>
        </div>
        <span
          className={`w-6 h-6 rounded-full flex items-center justify-center ${
            todayLog.inclineWalkDone ? 'bg-[#e63946] text-white' : 'bg-[#141517] border border-[#3a3e47]'
          }`}
        >
          {todayLog.inclineWalkDone && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
        </span>
      </button>
    </div>
  );
};
