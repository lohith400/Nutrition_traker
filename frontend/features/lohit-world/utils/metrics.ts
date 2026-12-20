import type { Exercise, NutritionSyncSummary, SubMuscleId, SyncMode, WorkoutSession } from '../types';

/** ACSM Gross, Net (MET - 1), and 72% Compensated Effective kcal */
export function calculateSessionKcal(met: number, weightKg: number, durationMin: number) {
  const safeMet = Math.max(1, met);
  const safeWeight = Math.max(30, weightKg);
  const safeMin = Math.max(0, durationMin);
  const gross = Math.round(((safeMet * 3.5 * safeWeight) / 200) * safeMin);
  const net = Math.round((((safeMet - 1) * 3.5 * safeWeight) / 200) * safeMin);
  const effective = Math.round(net * 0.72); // ~28% average physiological compensation
  return { gross, net, effective };
}

/** ISO local YYYY-MM-DD */
export function toDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(dateA + 'T00:00:00').getTime();
  const b = new Date(dateB + 'T00:00:00').getTime();
  return Math.round((b - a) / 86400000);
}

/** Foster sRPE load metrics, Monotony, Strain, and Split ACWR */
export function computeLoadTelemetry(sessions: WorkoutSession[], today: Date = new Date()) {
  const todayKey = toDateKey(today);
  const dailyTotal = new Array<number>(28).fill(0);
  const dailyStrength = new Array<number>(28).fill(0);
  const dailyCardio = new Array<number>(28).fill(0);

  let weeklySessions = 0;
  let weeklyDuration = 0;
  let weeklyNetKcal = 0;
  let weeklyEffKcal = 0;

  for (const s of sessions) {
    const diff = daysBetween(s.date, todayKey);
    if (diff >= 0 && diff < 28) {
      dailyTotal[diff] += s.srpeLoadAu;
      if (s.loadBucket === 'strength') dailyStrength[diff] += s.srpeLoadAu;
      else dailyCardio[diff] += s.srpeLoadAu;

      if (diff < 7) {
        weeklySessions += 1;
        weeklyDuration += s.durationMin;
        weeklyNetKcal += s.netKcal;
        weeklyEffKcal += s.effectiveKcal;
      }
    }
  }

  const week7 = dailyTotal.slice(0, 7);
  const acuteTotal = week7.reduce((a, b) => a + b, 0);
  const mean = acuteTotal / 7;
  const variance = week7.reduce((acc, v) => acc + (v - mean) ** 2, 0) / 7;
  const sd = Math.sqrt(variance);
  const monotony = sd > 0 ? Number((mean / sd).toFixed(2)) : null;
  const strain = monotony !== null ? Math.round(acuteTotal * monotony) : null;

  const calcAcwr = (arr: number[]): number | null => {
    const acute = arr.slice(0, 7).reduce((a, b) => a + b, 0);
    const chronic = arr.reduce((a, b) => a + b, 0) / 4;
    if (chronic < 20) return null;
    return Number((acute / chronic).toFixed(2));
  };

  return {
    weeklySessions,
    weeklyDuration,
    weeklySrpeAu: acuteTotal,
    weeklyNetKcal,
    weeklyEffKcal,
    monotony,
    strain,
    acwrStrength: calcAcwr(dailyStrength),
    acwrCardio: calcAcwr(dailyCardio),
    daily7: week7.reverse(), // oldest -> today
  };
}

/** Weekly fractional direct/indirect sets per sub-muscle (1.0 prime, 0.5 synergist) */
export function computeWeeklyMuscleSets(
  sessions: WorkoutSession[],
  exerciseMap: Record<string, Exercise>,
  today: Date = new Date()
): Record<string, number> {
  const todayKey = toDateKey(today);
  const counts: Record<string, number> = {};

  for (const s of sessions) {
    const diff = daysBetween(s.date, todayKey);
    if (diff < 0 || diff >= 7) continue;
    for (const entry of s.entries) {
      const ex = exerciseMap[entry.exerciseId];
      if (!ex) continue;
      const doneSets = entry.sets.filter((st) => st.done).length;
      if (doneSets === 0) continue;
      for (const m of ex.muscles.prime) counts[m] = (counts[m] || 0) + doneSets;
      for (const m of ex.muscles.synergist) counts[m] = (counts[m] || 0) + doneSets * 0.5;
    }
  }
  return counts;
}

export function getMuscleSetCount(counts: Record<string, number>, id: SubMuscleId): number {
  return Math.round((counts[id] || 0) * 10) / 10;
}

export function buildNutritionSyncSummary(
  sessions: WorkoutSession[],
  syncMode: SyncMode
): NutritionSyncSummary {
  const todayKey = toDateKey();
  const todaySessions = sessions.filter((s) => s.date === todayKey);
  const tel = computeLoadTelemetry(sessions);
  const sorted = [...sessions].sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  return {
    updatedAt: new Date().toISOString(),
    date: todayKey,
    syncMode,
    todayDurationMin: todaySessions.reduce((a, s) => a + s.durationMin, 0),
    todaySrpeAu: todaySessions.reduce((a, s) => a + s.srpeLoadAu, 0),
    todayGrossKcal: todaySessions.reduce((a, s) => a + s.grossKcal, 0),
    todayNetKcal: todaySessions.reduce((a, s) => a + s.netKcal, 0),
    todayEffectiveKcal: todaySessions.reduce((a, s) => a + s.effectiveKcal, 0),
    weeklySessions: tel.weeklySessions,
    weeklySrpeAu: tel.weeklySrpeAu,
    acwrStrength: tel.acwrStrength,
    acwrCardio: tel.acwrCardio,
    lastSessionTitle: sorted[0]?.title || null,
  };
}

/** Approximate Jack Daniels VDOT pace zones (min:sec / km) from 5K time + temperature */
export function computeVdotPaces(fiveKMinutes: number, tempC: number) {
  const clamped = Math.max(13, Math.min(45, fiveKMinutes));
  const racePaceSec = (clamped * 60) / 5;
  const heatFactor = tempC > 15 ? 1 + ((tempC - 15) / 5) * 0.02 : 1; // ~2% per 5°C above 15°C

  const fmt = (sec: number) => {
    const r = Math.round(sec);
    const m = Math.floor(r / 60);
    const s = r % 60;
    return `${m}:${String(s).padStart(2, '0')} /km`;
  };

  // Approximate VDOT index for display
  const v = 5000 / clamped; // m/min
  const vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v;
  const pct = 0.8 + 0.1894393 * Math.exp(-0.012778 * clamped) + 0.2989558 * Math.exp(-0.1932605 * clamped);
  const vdot = Math.round((vo2 / pct) * 10) / 10;

  return {
    vdot,
    heatPct: Math.round((heatFactor - 1) * 100),
    zones: [
      { code: 'E', name: 'Easy / Base', share: '75–80% wk', pace: `${fmt(racePaceSec * 1.24 * heatFactor)} – ${fmt(racePaceSec * 1.34 * heatFactor)}` },
      { code: 'M', name: 'Marathon', share: 'Moderate', pace: fmt(racePaceSec * 1.13 * heatFactor) },
      { code: 'T', name: 'Threshold', share: '10–15% wk', pace: fmt(racePaceSec * 1.07 * heatFactor) },
      { code: 'I', name: 'Interval (VO2)', share: '≤8% wk', pace: fmt(racePaceSec * 0.99) },
      { code: 'R', name: 'Repetition', share: '≤5% wk', pace: fmt(racePaceSec * 0.93) },
    ],
  };
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
