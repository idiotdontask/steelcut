import { useState, useEffect, useCallback } from 'react';
import { DailyLog, PhaseId, SteelCutState, UserSettings, WorkoutLog } from '../types';
import { DEFAULT_SETTINGS, MEALS, PHASE_CONFIG } from '../data/presets';
import { getTodayKey } from '../utils/sound';

const STORAGE_KEY = 'steelcut_state_v1';

function createEmptyDailyLog(date: string): DailyLog {
  return {
    date,
    meal1Done: false,
    meal2Done: false,
    meal3Done: false,
    extraCalories: 0,
    extraProtein: 0,
    steps: 0,
    inclineWalkDone: false
  };
}

function loadInitialState(): SteelCutState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SteelCutState>;
      return {
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        dailyLogs: parsed.dailyLogs || {},
        weights: parsed.weights || [{ date: getTodayKey(), weightKg: DEFAULT_SETTINGS.startWeightKg }],
        workouts: parsed.workouts || [],
        shoppingChecked: parsed.shoppingChecked || {}
      };
    }
  } catch {
    // Fallback to defaults
  }
  return {
    settings: DEFAULT_SETTINGS,
    dailyLogs: {},
    weights: [{ date: getTodayKey(), weightKg: DEFAULT_SETTINGS.startWeightKg }],
    workouts: [],
    shoppingChecked: {}
  };
}

export function getDailyTotals(log: DailyLog, settings: UserSettings) {
  const mealKcal =
    (log.meal1Done ? MEALS[0].kcal : 0) +
    (log.meal2Done ? MEALS[1].kcal : 0) +
    (log.meal3Done ? MEALS[2].kcal : 0);
  const mealProtein =
    (log.meal1Done ? MEALS[0].protein : 0) +
    (log.meal2Done ? MEALS[1].protein : 0) +
    (log.meal3Done ? MEALS[2].protein : 0);

  const calories = mealKcal + (log.extraCalories || 0);
  const protein = mealProtein + (log.extraProtein || 0);
  const effectiveStepTarget = Math.max(2000, settings.dailyStepTarget - (log.inclineWalkDone ? 2000 : 0));

  return { calories, protein, effectiveStepTarget };
}

export function computeStreak(dailyLogs: Record<string, DailyLog>, settings: UserSettings): number {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const log = dailyLogs[key];
    if (!log) {
      if (i === 0) continue; // Today not finished yet
      break;
    }
    const { calories, effectiveStepTarget } = getDailyTotals(log, settings);
    const hitSteps = log.steps >= effectiveStepTarget;
    const hitCals = calories > 0 && calories <= settings.dailyCalorieTarget + 150;
    if (hitSteps && hitCals) {
      streak++;
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function useSteelCutStore() {
  const [state, setState] = useState<SteelCutState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const todayKey = getTodayKey();
  const todayLog: DailyLog = state.dailyLogs[todayKey] || createEmptyDailyLog(todayKey);

  const updateTodayLog = useCallback(
    (updater: (prev: DailyLog) => DailyLog) => {
      setState((prev) => {
        const key = getTodayKey();
        const current = prev.dailyLogs[key] || createEmptyDailyLog(key);
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [key]: updater(current)
          }
        };
      });
    },
    []
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch }
    }));
  }, []);

  const setPhase = useCallback((phase: PhaseId) => {
    setState((prev) => {
      const cfg = PHASE_CONFIG[phase];
      const steps =
        phase === 'phase1' || phase === 'dietBreak'
          ? prev.settings.juneTarget === '100'
            ? 16000
            : 14000
          : cfg.defaultSteps;
      return {
        ...prev,
        settings: {
          ...prev.settings,
          phase,
          dailyCalorieTarget: cfg.calories,
          dailyProteinTarget: cfg.protein,
          dailyStepTarget: steps
        }
      };
    });
  }, []);

  const setJuneTarget = useCallback((juneTarget: '102' | '100') => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        juneTarget,
        dailyStepTarget:
          prev.settings.phase === 'phase2'
            ? prev.settings.dailyStepTarget
            : juneTarget === '100'
            ? 16000
            : 14000
      }
    }));
  }, []);

  const logWeight = useCallback((date: string, weightKg: number) => {
    setState((prev) => {
      const filtered = prev.weights.filter((w) => w.date !== date);
      const next = [...filtered, { date, weightKg }].sort((a, b) => a.date.localeCompare(b.date));
      return { ...prev, weights: next };
    });
  }, []);

  const saveWorkout = useCallback((workout: WorkoutLog) => {
    setState((prev) => {
      const exists = prev.workouts.some((w) => w.id === workout.id);
      const workouts = exists
        ? prev.workouts.map((w) => (w.id === workout.id ? workout : w))
        : [workout, ...prev.workouts];
      return { ...prev, workouts };
    });
  }, []);

  const toggleShoppingItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      shoppingChecked: {
        ...prev.shoppingChecked,
        [id]: !prev.shoppingChecked[id]
      }
    }));
  }, []);

  const importState = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<SteelCutState>;
      if (!parsed.settings) return false;
      setState({
        settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
        dailyLogs: parsed.dailyLogs || {},
        weights: parsed.weights || [],
        workouts: parsed.workouts || [],
        shoppingChecked: parsed.shoppingChecked || {}
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const nextWorkoutType: 'A' | 'B' =
    state.workouts.length === 0 ? 'A' : state.workouts[0].type === 'A' ? 'B' : 'A';

  return {
    state,
    todayLog,
    todayKey,
    nextWorkoutType,
    streak: computeStreak(state.dailyLogs, state.settings),
    updateTodayLog,
    updateSettings,
    setPhase,
    setJuneTarget,
    logWeight,
    saveWorkout,
    toggleShoppingItem,
    importState
  };
}
