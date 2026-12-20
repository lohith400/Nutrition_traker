import type { Exercise, LohitWorldSettings, NutritionSyncSummary, WorkoutSession } from '../types';

export const KEYS = {
  overrides: 'lohit_world_trainer_overrides_v1',
  custom: 'lohit_world_custom_exercises_v1',
  sessions: 'lohit_world_sessions_v1',
  settings: 'lohit_world_settings_v1',
  sync: 'lohit_world_nutrition_sync_v1',
} as const;

export const SYNC_EVENT = 'lohit-world:sync-updated';

export const DEFAULT_SETTINGS: LohitWorldSettings = {
  theme: 'fresh',
  weightKg: 70,
  syncMode: 'adaptive_fixed',
  customAvatarUrl: '',
  athleteName: 'Lohith',
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export const loadSettings = (): LohitWorldSettings => {
  const stored = safeRead<Partial<LohitWorldSettings>>(KEYS.settings, {});
  const merged = { ...DEFAULT_SETTINGS, ...stored };
  // One-time move from the old dark default to the new light theme.
  if (typeof window !== 'undefined' && !window.localStorage.getItem('lohit_world_theme_v2')) {
    merged.theme = 'fresh';
    try { window.localStorage.setItem('lohit_world_theme_v2', '1'); } catch { /* ignore */ }
  }
  return merged;
};
export const saveSettings = (s: LohitWorldSettings) => safeWrite(KEYS.settings, s);

export const loadOverrides = (): Record<string, Partial<Exercise>> =>
  safeRead<Record<string, Partial<Exercise>>>(KEYS.overrides, {});
export const saveOverrides = (o: Record<string, Partial<Exercise>>) => safeWrite(KEYS.overrides, o);

export const loadCustomExercises = (): Exercise[] => safeRead<Exercise[]>(KEYS.custom, []);
export const saveCustomExercises = (list: Exercise[]) => safeWrite(KEYS.custom, list);

export const loadSessions = (): WorkoutSession[] => safeRead<WorkoutSession[]>(KEYS.sessions, []);
export const saveSessions = (list: WorkoutSession[]) => safeWrite(KEYS.sessions, list);

export const writeNutritionSyncSummary = (summary: NutritionSyncSummary) => {
  safeWrite(KEYS.sync, summary);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: summary }));
  }
};

export const readNutritionSyncSummary = (): NutritionSyncSummary | null =>
  safeRead<NutritionSyncSummary | null>(KEYS.sync, null);

export const subscribeNutritionSync = (cb: (summary: NutritionSyncSummary | null) => void): (() => void) => {
  if (typeof window === 'undefined') return () => {};
  const handler = () => cb(readNutritionSyncSummary());
  window.addEventListener(SYNC_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(SYNC_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
};
