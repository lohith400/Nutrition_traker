import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Check, Clock, Footprints, Flame, Play, Plus, Users } from 'lucide-react';
import type { Exercise, LohitWorldSettings, PlannedWorkout, SessionTemplate, Student, WorkoutSession } from '../types';
import { TEMPLATES } from '../data/templates';
import { DemoStage } from '../components/DemoStage';
import {
  disciplineColor, disciplineName, formatDay, formatMinutes, streakDays, todayIso, weekDays, weekStart,
} from '../utils/planner';

interface TodayViewProps {
  plan: PlannedWorkout[];
  sessions: WorkoutSession[];
  students: Student[];
  exerciseMap: Record<string, Exercise>;
  settings: LohitWorldSettings;
  onStartPlanned: (item: PlannedWorkout) => void;
  onQuickStart: (t: SessionTemplate) => void;
  onNavigate: (path: string) => void;
}

const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '');

/** Today's steps and burn from NutriSync (read only). Hidden if the backend is not reachable. */
function useNutriSyncToday() {
  const [data, setData] = useState<{ steps: number; kcal: number } | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`${API}/api/fitness/today`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (live && j && j.status === 'ok') setData({ steps: j.steps || 0, kcal: j.calories_burned || 0 }); })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  return data;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function TodayView({ plan, sessions, students, exerciseMap, settings, onStartPlanned, onQuickStart, onNavigate }: TodayViewProps) {
  const today = todayIso();
  const days = weekDays(weekStart(today));
  const fit = useNutriSyncToday();

  const mine = plan.filter((p) => !p.studentId);
  const todays = mine.filter((p) => p.date === today).sort((a, b) => (a.startTime || '99').localeCompare(b.startTime || '99'));
  const next = todays.find((p) => !p.doneSessionId);
  const coaching = plan.filter((p) => p.studentId && p.date === today);
  const studentName = (id?: string | null) => students.find((s) => s.id === id)?.name ?? 'Student';

  const demo = useMemo(() => {
    const id = next?.exerciseIds.find((x) => exerciseMap[x]) ?? 'surya-namaskar';
    return exerciseMap[id] ?? Object.values(exerciseMap)[0];
  }, [next, exerciseMap]);

  const weekPlanned = mine.filter((p) => days.includes(p.date));
  const weekDone = weekPlanned.filter((p) => p.doneSessionId).length;
  const weekMinutes = sessions.filter((s) => days.includes(s.date)).reduce((a, s) => a + s.durationMin, 0);
  const streak = streakDays(sessions);
  const name = settings.athleteName?.split(' ')[0] || 'Lohith';

  return (
    <div className="lw2-page">
      <header className="lw2-page-head">
        <p className="lw2-eyebrow">{formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="lw2-title">{greeting()}, {name}.</h1>
        <p className="lw2-lede">
          {next ? <>Next up: <strong>{next.title}</strong>{next.startTime ? ` at ${next.startTime}` : ''}.</>
            : todays.length ? 'Everything planned for today is done. Nice work.'
              : 'Nothing planned for today yet.'}
        </p>
      </header>

      <section className="lw2-today-grid">
        <article className="lw2-card lw2-next">
          <div className="lw2-next-text">
            <span className="lw2-label">{next ? 'Next session' : 'Movement of the day'}</span>
            <h2 className="lw2-h2">{next ? next.title : demo.name}</h2>
            {next && (
              <p className="lw2-meta">
                <span className="lw2-chip" style={{ ['--c' as string]: disciplineColor(next.modality) }}>{disciplineName(next.modality)}</span>
                <span><Clock size={14} /> {formatMinutes(next.durationMin)}</span>
                <span>{next.exerciseIds.length} exercises</span>
              </p>
            )}
            <p className="lw2-muted">Showing: <strong>{demo.name}</strong>. {demo.purpose}</p>
            {next && (
              <ul className="lw2-ex-list">
                {next.exerciseIds.slice(0, 5).map((id) => exerciseMap[id] && (
                  <li key={id}>
                    <button type="button" onClick={() => onNavigate(`/workout/exercise/${id}`)}>{exerciseMap[id].name}<ArrowRight size={14} /></button>
                  </li>
                ))}
              </ul>
            )}
            <div className="lw2-actions">
              {next ? (
                <button type="button" className="lw2-btn lw2-btn-primary" onClick={() => onStartPlanned(next)}><Play size={16} /> Start session</button>
              ) : (
                <button type="button" className="lw2-btn lw2-btn-primary" onClick={() => onNavigate(`/workout/plan?add=${today}`)}><Plus size={16} /> Plan today</button>
              )}
              <button type="button" className="lw2-btn" onClick={() => onNavigate(`/workout/exercise/${demo.id}`)}>How to do it</button>
            </div>
          </div>
          <DemoStage exercise={demo} theme={settings.theme} customAvatarUrl={settings.customAvatarUrl} />
        </article>

        <aside className="lw2-side">
          <div className="lw2-card lw2-stats">
            <div><span className="lw2-label">This week</span><strong>{weekDone} of {weekPlanned.length}</strong><span className="lw2-muted">planned sessions done</span></div>
            <div><span className="lw2-label">Time trained</span><strong>{formatMinutes(weekMinutes)}</strong><span className="lw2-muted">since Monday</span></div>
            <div><span className="lw2-label">Streak</span><strong>{streak} {streak === 1 ? 'day' : 'days'}</strong><span className="lw2-muted">in a row</span></div>
            {fit && (
              <div className="lw2-fit">
                <span><Footprints size={15} /> {fit.steps.toLocaleString()} steps</span>
                <span><Flame size={15} /> {Math.round(fit.kcal).toLocaleString()} kcal</span>
                <span className="lw2-muted">from NutriSync today</span>
              </div>
            )}
          </div>

          {coaching.length > 0 && (
            <div className="lw2-card">
              <h3 className="lw2-h3"><Users size={16} /> Coaching today</h3>
              <ul className="lw2-rows">
                {coaching.map((c) => (
                  <li key={c.id}>
                    <span className="lw2-dot" style={{ background: disciplineColor(c.modality) }} />
                    <span><strong>{studentName(c.studentId)}</strong> · {c.title}</span>
                    <span className="lw2-muted">{c.startTime || ''}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </section>

      <section className="lw2-section">
        <div className="lw2-section-head">
          <h2 className="lw2-h2"><CalendarDays size={18} /> Your week</h2>
          <button type="button" className="lw2-btn lw2-btn-ghost" onClick={() => onNavigate('/workout/plan')}>Open planner <ArrowRight size={15} /></button>
        </div>
        <div className="lw2-week-strip">
          {days.map((d) => {
            const items = mine.filter((p) => p.date === d);
            return (
              <button type="button" key={d} className={`lw2-day ${d === today ? 'is-today' : ''}`} onClick={() => onNavigate(`/workout/plan?day=${d}`)}>
                <span className="lw2-day-name">{formatDay(d, { weekday: 'short' })}</span>
                <span className="lw2-day-num">{formatDay(d, { day: 'numeric' })}</span>
                <span className="lw2-day-items">
                  {items.length === 0 && <span className="lw2-muted">Rest</span>}
                  {items.slice(0, 3).map((p) => (
                    <span key={p.id} className="lw2-day-item" style={{ ['--c' as string]: disciplineColor(p.modality) }}>
                      {p.doneSessionId && <Check size={12} />}{p.title}
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="lw2-section">
        <div className="lw2-section-head">
          <h2 className="lw2-h2">Quick start</h2>
          <span className="lw2-muted">Start a ready-made session now, without planning it.</span>
        </div>
        <div className="lw2-template-grid">
          {TEMPLATES.slice(0, 8).map((t) => (
            <button type="button" key={t.id} className="lw2-template" onClick={() => onQuickStart(t)} style={{ ['--c' as string]: disciplineColor(t.modality) }}>
              <span className="lw2-template-top"><span className="lw2-chip">{disciplineName(t.modality)}</span><span className="lw2-muted">{t.durationMin} min</span></span>
              <strong>{t.title}</strong>
              <span className="lw2-muted">{t.summary}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
