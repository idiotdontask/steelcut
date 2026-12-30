export type PhaseId = 'phase1' | 'dietBreak' | 'phase2';

export interface ReminderItem {
  id: string;
  label: string;
  time: string; // "HH:mm"
  enabled: boolean;
  days?: number[]; // 0=Sun..6=Sat
}

export interface UserSettings {
  heightCm: number;
  startWeightKg: number;
  age: number;
  phase: PhaseId;
  juneTarget: '102' | '100';
  dailyCalorieTarget: number;
  dailyProteinTarget: number;
  dailyStepTarget: number;
  batchMode: '1-day' | '2-day';
  gymDays: number[];
  reminders: ReminderItem[];
}

export interface DailyLog {
  date: string; // "YYYY-MM-DD"
  meal1Done: boolean;
  meal2Done: boolean;
  meal3Done: boolean;
  extraCalories: number;
  extraProtein: number;
  steps: number;
  inclineWalkDone: boolean;
  workoutId?: string;
}

export interface WeightEntry {
  date: string; // "YYYY-MM-DD"
  weightKg: number;
}

export interface WorkoutSet {
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface WorkoutExerciseLog {
  name: string;
  targetReps: string;
  sets: WorkoutSet[];
}

export interface WorkoutLog {
  id: string;
  date: string;
  type: 'A' | 'B';
  exercises: WorkoutExerciseLog[];
}

export interface SteelCutState {
  settings: UserSettings;
  dailyLogs: Record<string, DailyLog>;
  weights: WeightEntry[];
  workouts: WorkoutLog[];
  shoppingChecked: Record<string, boolean>;
}
