import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { Exercise, ModalitySlug, PlannedWorkout, WorkoutSession } from '../types';
import { addDays, disciplineColor, disciplineName, formatDay, formatMinutes, sessionModality, streakDays, todayIso } from '../utils/planner';

interface ProgressViewProps {
  sessions: WorkoutSession[];
  plan: PlannedWorkout[];
  exerciseMap: Record<string, Exercise>;
  onDeleteSession: (id: string) => void;
}

const RANGES = [7, 30, 90] as const;

export function ProgressView({ sessions, plan, exerciseMap, onDeleteSession }: ProgressViewProps) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const today = todayIso();
  const from = addDays(today, -(range - 1));
  const inRange = sessions.filter((s) => s.date >= from && s.date <= today).sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  const minutes = inRange.reduce((a, s) => a + s.durationMin, 0);
  const kcal = inRange.reduce((a, s) => a + (s.grossKcal || 0), 0);
  const planned = plan.filter((p) => !p.studentId && p.date >= from && p.date <= today);
  const kept = planned.filter((p) => p.doneSessionId).length;

  const mix = useMemo(() => {
    const m = new Map<ModalitySlug, number>();
    inRange.forEach((s) => { const k = sessionModality(s, exerciseMap); m.set(k, (m.get(k) || 0) + s.durationMin); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [inRange, exerciseMap]);
  const maxMix = Math.max(1, ...mix.map(([, v]) => v));

  // Minutes per day for the bar strip (last 14 days at most, so it stays readable).
  const stripDays = Array.from({ length: Math.min(range, 14) }, (_, i) => addDays(today, -(Math.min(range, 14) - 1 - i)));
  const perDay = stripDays.map((d) => sessions.filter((s) => s.date === d).reduce((a, s) => a + s.durationMin, 0));
  const maxDay = Math.max(30, ...perDay);

  return (
    <div className="lw2-page">
      <header className="lw2-page-head lw2-row-head">
        <div>
          <p className="lw2-eyebrow">Progress</p>
          <h1 className="lw2-title">How your training is going</h1>
        </div>
        <div className="lw2-seg" role="tablist" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r} type="button" role="tab" aria-selected={range === r} className={range === r ? 'is-on' : ''} onClick={() => setRange(r)}>{r} days</button>
          ))}
        </div>
      </header>

      <section className="lw2-kpis">
        <div className="lw2-card"><span className="lw2-label">Sessions</span><strong>{inRange.length}</strong><span className="lw2-muted">finished</span></div>
        <div className="lw2-card"><span className="lw2-label">Time trained</span><strong>{formatMinutes(minutes)}</strong><span className="lw2-muted">{inRange.length ? `about ${formatMinutes(minutes / inRange.length)} each` : 'no sessions yet'}</span></div>
        <div className="lw2-card"><span className="lw2-label">Plan kept</span><strong>{planned.length ? `${Math.round((kept / planned.length) * 100)}%` : '—'}</strong><span className="lw2-muted">{kept} of {planned.length} planned sessions</span></div>
        <div className="lw2-card"><span className="lw2-label">Streak</span><strong>{streakDays(sessions)} days</strong><span className="lw2-muted">{Math.round(kcal).toLocaleString()} kcal burned (estimate)</span></div>
      </section>

      <section className="lw2-two-col">
        <div className="lw2-card">
          <h2 className="lw2-h3">Minutes per day</h2>
          <div className="lw2-bars" role="img" aria-label="Training minutes per day">
            {stripDays.map((d, i) => (
              <div key={d} className="lw2-bar-col" title={`${formatDay(d)}: ${perDay[i]} min`}>
                <span className="lw2-bar" style={{ height: `${(perDay[i] / maxDay) * 100}%` }} />
                <span className="lw2-bar-label">{formatDay(d, { weekday: 'narrow' })}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="lw2-card">
          <h2 className="lw2-h3">Where your time went</h2>
          {mix.length === 0 && <p className="lw2-muted">Finish a session to see your mix of disciplines.</p>}
          <ul className="lw2-hbars">
            {mix.map(([m, v]) => (
              <li key={m}>
                <span>{disciplineName(m)}</span>
                <span className="lw2-hbar"><span style={{ width: `${(v / maxMix) * 100}%`, background: disciplineColor(m) }} /></span>
                <span className="lw2-muted">{formatMinutes(v)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lw2-card">
        <h2 className="lw2-h3">Session history</h2>
        {inRange.length === 0 && <p className="lw2-muted">No finished sessions in this range yet. Start one from Today or the planner.</p>}
        <ul className="lw2-history">
          {inRange.map((s) => {
            const m = sessionModality(s, exerciseMap);
            const sets = s.entries.reduce((a, e) => a + e.sets.filter((x) => x.done).length, 0);
            return (
              <li key={s.id}>
                <span className="lw2-dot" style={{ background: disciplineColor(m) }} />
                <span className="lw2-history-main">
                  <strong>{s.title}</strong>
                  <span className="lw2-muted">{formatDay(s.date, { weekday: 'short', day: 'numeric', month: 'short' })} · {disciplineName(m)} · {formatMinutes(s.durationMin)} · {sets} sets · effort {s.sessionRpe}/10</span>
                </span>
                <button type="button" className="lw2-mini" onClick={() => { if (window.confirm('Delete this session from your history?')) onDeleteSession(s.id); }} aria-label="Delete session"><Trash2 size={13} /></button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
