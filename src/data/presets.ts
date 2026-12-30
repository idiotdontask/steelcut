import { PhaseId, UserSettings, WorkoutExerciseLog } from '../types';

export const MEALS = [
  {
    key: 'meal1Done' as const,
    slot: 'Breakfast',
    name: 'Skyr & Oats',
    fullName: 'Skyr & Oats Bowl',
    kcal: 620,
    protein: 58
  },
  {
    key: 'meal2Done' as const,
    slot: 'Lunch',
    name: 'Chicken & Rice',
    fullName: 'Instant Pot Chicken & Rice (1)',
    kcal: 650,
    protein: 59
  },
  {
    key: 'meal3Done' as const,
    slot: 'Dinner',
    name: 'Chicken & Rice',
    fullName: 'Instant Pot Chicken & Rice (2)',
    kcal: 650,
    protein: 59
  }
];

export const PHASE_CONFIG: Record<
  PhaseId,
  { label: string; subtitle: string; calories: number; protein: number; defaultSteps: number }
> = {
  phase1: {
    label: 'Phase 1',
    subtitle: 'Push to June 1 (100–102 kg)',
    calories: 2000,
    protein: 175,
    defaultSteps: 14000
  },
  dietBreak: {
    label: 'Diet Break',
    subtitle: '7-Day Maintenance Reset',
    calories: 2650,
    protein: 175,
    defaultSteps: 14000
  },
  phase2: {
    label: 'Phase 2',
    subtitle: 'Finish to ~15% BF (84–86 kg)',
    calories: 1900,
    protein: 175,
    defaultSteps: 10000
  }
};

export const WORKOUT_TEMPLATES: Record<'A' | 'B', { name: string; targetReps: string; defaultWeight: number }[]> = {
  A: [
    { name: 'Goblet Squat / Leg Press', targetReps: '3 × 10', defaultWeight: 24 },
    { name: 'Dumbbell / Machine Chest Press', targetReps: '3 × 10', defaultWeight: 22 },
    { name: 'Lat Pulldown', targetReps: '3 × 10', defaultWeight: 55 },
    { name: 'Dumbbell Shoulder Press', targetReps: '3 × 10', defaultWeight: 16 },
    { name: 'Plank (45s) / Cable Crunch', targetReps: '3 × 12', defaultWeight: 30 }
  ],
  B: [
    { name: 'Dumbbell RDL / Leg Curl', targetReps: '3 × 10', defaultWeight: 24 },
    { name: 'Incline Dumbbell Press', targetReps: '3 × 10', defaultWeight: 20 },
    { name: 'Seated Cable Row', targetReps: '3 × 10', defaultWeight: 50 },
    { name: 'Lateral Raises', targetReps: '3 × 12', defaultWeight: 10 },
    { name: 'Bicep Curls + Tricep Pushdowns', targetReps: '3 × 12', defaultWeight: 14 }
  ]
};

export function createEmptyWorkoutExercises(
  type: 'A' | 'B',
  lastSameTypeExercises?: WorkoutExerciseLog[]
): WorkoutExerciseLog[] {
  return WORKOUT_TEMPLATES[type].map((tpl, idx) => {
    const prev = lastSameTypeExercises?.[idx];
    const prevWeight = prev?.sets[0]?.weightKg ?? tpl.defaultWeight;
    return {
      name: tpl.name,
      targetReps: tpl.targetReps,
      sets: [
        { weightKg: prevWeight, reps: 10, completed: false },
        { weightKg: prevWeight, reps: 10, completed: false },
        { weightKg: prevWeight, reps: 10, completed: false }
      ]
    };
  });
}

export const DEFAULT_SETTINGS: UserSettings = {
  heightCm: 185,
  startWeightKg: 125.0,
  age: 25,
  phase: 'phase1',
  juneTarget: '102',
  dailyCalorieTarget: 2000,
  dailyProteinTarget: 175,
  dailyStepTarget: 14000,
  batchMode: '2-day',
  gymDays: [1, 3, 5],
  reminders: [
    { id: 'daily-brief', label: 'Daily Brief (Steps + Gym / Rest)', time: '08:00', enabled: true },
    { id: 'weigh', label: 'Morning Weigh-In', time: '07:30', enabled: true, days: [1, 3, 5, 0] },
    { id: 'steps', label: 'Evening Step Check-In', time: '19:30', enabled: true }
  ]
};

export const SHOPPING_GROUPS = [
  {
    group: 'Protein & Dairy',
    items: [
      { id: 'chicken', name: 'Raw Chicken Breast', perDay: 450, unit: 'g' },
      { id: 'skyr', name: 'Skyr / 0–2% Greek Yogurt', perDay: 350, unit: 'g' }
    ]
  },
  {
    group: 'Carbs & Produce',
    items: [
      { id: 'rice', name: 'White Rice (dry)', perDay: 180, unit: 'g' },
      { id: 'veggies', name: 'Frozen Mixed Veggies', perDay: 200, unit: 'g' },
      { id: 'oats', name: 'Rolled Oats', perDay: 60, unit: 'g' },
      { id: 'bananas', name: 'Bananas', perDay: 1, unit: 'pc' }
    ]
  },
  {
    group: 'Pantry',
    items: [
      { id: 'bouillon', name: 'Chicken Bouillon Cubes', perDay: 1, unit: 'cube' },
      { id: 'spices', name: 'Salt, Garlic Powder, Paprika', perDay: 0, unit: 'stock' },
      { id: 'sauces', name: 'Soy Sauce, Sriracha, Mustard', perDay: 0, unit: 'stock' }
    ]
  }
];
