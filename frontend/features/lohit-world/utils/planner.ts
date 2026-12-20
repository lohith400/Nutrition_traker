import type { ModalitySlug, PlannedWorkout, Student, WorkoutSession, Exercise } from '../types';

const PLAN_KEY = 'lohit_world_plan_v1';
const STUDENTS_KEY = 'lohit_world_students_v1';

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}

export const loadPlan = () => read<PlannedWorkout[]>(PLAN_KEY, []);
export const savePlan = (p: PlannedWorkout[]) => write(PLAN_KEY, p);
export const loadStudents = () => read<Student[]>(STUDENTS_KEY, []);
export const saveStudents = (s: Student[]) => write(STUDENTS_KEY, s);

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/* ---------- Dates (local calendar days, Monday-first weeks) ---------- */

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIso(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, n: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

export function weekStart(iso: string): string {
  const d = parseIso(iso);
  const shift = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - shift);
  return isoDate(d);
}

export function weekDays(startIso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(startIso, i));
}

export const todayIso = () => isoDate(new Date());

export function formatDay(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric' }) {
  return parseIso(iso).toLocaleDateString(undefined, opts);
}

export function formatMinutes(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

/* ---------- Disciplines ---------- */

export const DISCIPLINES: { slug: ModalitySlug; name: string; color: string }[] = [
  { slug: 'gym', name: 'Strength', color: '#1f6b45' },
  { slug: 'calisthenics', name: 'Calisthenics', color: '#b7791f' },
  { slug: 'core', name: 'Core', color: '#6c4658' },
  { slug: 'running', name: 'Running', color: '#c85a32' },
  { slug: 'hiit', name: 'HIIT', color: '#a3392b' },
  { slug: 'zumba', name: 'Dance cardio', color: '#b5527a' },
  { slug: 'yoga', name: 'Yoga', color: '#5b8266' },
  { slug: 'mobility', name: 'Mobility', color: '#2f7f86' },
];

const BY_SLUG = Object.fromEntries(DISCIPLINES.map((d) => [d.slug, d]));
export const disciplineName = (s: ModalitySlug) => BY_SLUG[s]?.name ?? s;
export const disciplineColor = (s: ModalitySlug) => BY_SLUG[s]?.color ?? '#5d6e63';

/** The discipline a finished session mostly belonged to (from its first exercise). */
export function sessionModality(s: WorkoutSession, exerciseMap: Record<string, Exercise>): ModalitySlug {
  for (const e of s.entries) {
    const ex = exerciseMap[e.exerciseId];
    if (ex?.modalities[0]) return ex.modalities[0];
  }
  return s.loadBucket === 'cardio' ? 'running' : 'gym';
}

/** Consecutive days up to today with at least one finished session. */
export function streakDays(sessions: WorkoutSession[]): number {
  const days = new Set(sessions.map((s) => s.date));
  let n = 0;
  let d = todayIso();
  if (!days.has(d)) d = addDays(d, -1); // today not trained yet: count from yesterday
  while (days.has(d)) { n += 1; d = addDays(d, -1); }
  return n;
}
