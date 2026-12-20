export type ModalitySlug =
  | 'gym'
  | 'calisthenics'
  | 'core'
  | 'running'
  | 'hiit'
  | 'zumba'
  | 'yoga'
  | 'mobility';

export type BodyRegionId =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'legs'
  | 'neck';

export type SubMuscleId =
  | 'upper_chest'
  | 'mid_lower_chest'
  | 'lats'
  | 'traps'
  | 'mid_back'
  | 'lower_back'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'neck_flexors';

export type MuscleRole = 'prime' | 'synergist' | 'stabilizer';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type ForceType = 'push' | 'pull' | 'static' | 'hinge' | 'carry' | 'cardio' | 'flow';
export type MechanicType = 'compound' | 'isolation' | 'isometric' | 'cyclical' | 'mobility';
export type GoalKey = 'strength' | 'hypertrophy' | 'endurance' | 'power' | 'mobility';
export type LoadBucket = 'strength' | 'cardio';
export type ThemeMode = 'fresh' | 'crimson' | 'noir';
export type SyncMode = 'adaptive_fixed' | 'sedentary_plus_net' | 'carb_periodized';

export type AnimType =
  | 'bench_press'
  | 'squat'
  | 'hinge'
  | 'pushup'
  | 'pullup'
  | 'row'
  | 'press_overhead'
  | 'curl'
  | 'tricep_ext'
  | 'lateral_raise'
  | 'plank'
  | 'side_plank'
  | 'lunge'
  | 'hip_thrust'
  | 'calf_raise'
  | 'leg_curl'
  | 'run'
  | 'jump'
  | 'kb_swing'
  | 'yoga_flow'
  | 'mobility_cars'
  | 'dead_bug'
  | 'bird_dog'
  | 'dip'
  | 'shrug'
  | 'idle';

export type PropType = 'none' | 'bench_barbell' | 'barbell' | 'dumbbells' | 'pullup_bar' | 'kettlebell' | 'mat' | 'dip_bars';

export interface ExerciseStep {
  phase: string;
  title: string;
  cue: string;
  /** Normalized progress in [0, 1] for scrubbing the 3D stage */
  t: number;
}

export interface ExerciseMistake {
  fault: string;
  fix: string;
}

export interface GoalPrescription {
  sets: string;
  reps: string;
  intensity: string;
  rest: string;
}

export interface Exercise {
  id: string;
  name: string;
  subtitle?: string;
  modalities: ModalitySlug[];
  region: BodyRegionId;
  subMuscles: SubMuscleId[];
  muscles: {
    prime: SubMuscleId[];
    synergist: SubMuscleId[];
    stabilizer: SubMuscleId[];
  };
  difficulty: DifficultyLevel;
  force: ForceType;
  mechanic: MechanicType;
  equipment: string[];
  met: number;
  loadBucket: LoadBucket;
  purpose: string;
  setup: string[];
  steps: ExerciseStep[];
  breathing: string;
  valsalvaWarning?: boolean;
  tempo: string;
  mistakes: ExerciseMistake[];
  regressions: string[];
  progressions: string[];
  prescriptions: Partial<Record<GoalKey, GoalPrescription>>;
  animType: AnimType;
  propType: PropType;
  defaultCamera?: 'front' | 'threeQuarter' | 'side' | 'back' | 'top';
  tier: 'animated_3d' | 'keypose_3d';
  isCustom?: boolean;
}

export interface ModalityInfo {
  slug: ModalitySlug;
  name: string;
  shortName: string;
  tagline: string;
  adaptation: string;
  metRange: string;
  anchor: string;
  subStyles: string[];
  accentNote: string;
  loadBucket: LoadBucket;
}

export interface SubMuscleInfo {
  id: SubMuscleId;
  name: string;
  region: BodyRegionId;
  anatomy: string;
  action: string;
  weeklyTarget: [number, number];
}

export interface BodyRegionInfo {
  id: BodyRegionId;
  name: string;
  tagline: string;
  subMuscles: SubMuscleId[];
  bridgeSubMuscles?: SubMuscleId[];
  bridgeNote?: string;
}

export interface GoalBlueprint {
  id: string;
  name: string;
  subtitle: string;
  calorieTarget: string;
  proteinTarget: string;
  weeklySplit: string;
  syncMode: SyncMode;
  modalities: ModalitySlug[];
  focusNotes: string[];
  sampleExerciseIds: string[];
}

export interface LoggedSet {
  id: string;
  weightKg: number;
  reps: number;
  rir: number;
  done: boolean;
}

export interface SessionExerciseEntry {
  exerciseId: string;
  sets: LoggedSet[];
  note?: string;
}

export interface WorkoutSession {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  completedAt: string;
  durationMin: number;
  sessionRpe: number; // 1-10
  srpeLoadAu: number;
  loadBucket: LoadBucket;
  avgMet: number;
  grossKcal: number;
  netKcal: number;
  effectiveKcal: number;
  entries: SessionExerciseEntry[];
}

export interface LohitWorldSettings {
  theme: ThemeMode;
  weightKg: number;
  syncMode: SyncMode;
  customAvatarUrl: string;
  athleteName: string;
}

export interface NutritionSyncSummary {
  updatedAt: string;
  date: string;
  syncMode: SyncMode;
  todayDurationMin: number;
  todaySrpeAu: number;
  todayGrossKcal: number;
  todayNetKcal: number;
  todayEffectiveKcal: number;
  weeklySessions: number;
  weeklySrpeAu: number;
  acwrStrength: number | null;
  acwrCardio: number | null;
  lastSessionTitle: string | null;
}

/* ---------- Planner (weekly schedule) and coaching ---------- */

export interface PlannedWorkout {
  id: string;
  date: string; // YYYY-MM-DD
  modality: ModalitySlug;
  title: string;
  startTime?: string; // HH:MM
  durationMin: number;
  exerciseIds: string[];
  notes?: string;
  studentId?: string | null; // null/undefined = my own session
  doneSessionId?: string | null;
  doneAt?: string | null;
}

export interface Student {
  id: string;
  name: string;
  goal: string;
  level: DifficultyLevel;
  focus: ModalitySlug[];
  notes: string;
  createdAt: string;
}

export interface SessionTemplate {
  id: string;
  modality: ModalitySlug;
  title: string;
  durationMin: number;
  level: DifficultyLevel;
  summary: string;
  exerciseIds: string[];
}
