import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, Check, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import type { Exercise, ModalitySlug, PlannedWorkout, Student } from '../types';
import { TEMPLATES } from '../data/templates';
import {
  DISCIPLINES, addDays, disciplineColor, disciplineName, formatDay, formatMinutes, todayIso, uid, weekDays, weekStart,
} from '../utils/planner';

interface PlanViewProps {
  plan: PlannedWorkout[];
  students: Student[];
  exerciseMap: Record<string, Exercise>;
  focusDay: string | null;
  addDay: string | null;
  forStudent: string | null;
  onChange: (next: PlannedWorkout[]) => void;
  onStartPlanned: (item: PlannedWorkout) => void;
}

type Draft = Omit<PlannedWorkout, 'id'> & { id?: string };

function blankDraft(date: string, studentId: string | null): Draft {
  const t = TEMPLATES[0];
  return { date, modality: t.modality, title: t.title, durationMin: t.durationMin, exerciseIds: [...t.exerciseIds], startTime: '07:00', notes: '', studentId };
}

export function PlanView({ plan, students, exerciseMap, focusDay, addDay, forStudent, onChange, onStartPlanned }: PlanViewProps) {
  const today = todayIso();
  const [start, setStart] = useState(() => weekStart(focusDay || addDay || today));
  const [who, setWho] = useState<string>(forStudent || 'me');
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    if (addDay) setDraft(blankDraft(addDay, forStudent));
  }, [addDay, forStudent]);

  const days = weekDays(start);
  const visible = plan.filter((p) => (who === 'all' ? true : who === 'me' ? !p.studentId : p.studentId === who));
  const weekItems = visible.filter((p) => days.includes(p.date));
  const totalMin = weekItems.reduce((a, p) => a + p.durationMin, 0);
  const studentName = (id?: string | null) => students.find((s) => s.id === id)?.name;

  const byDiscipline = useMemo(() => {
    const m = new Map<ModalitySlug, number>();
    weekItems.forEach((p) => m.set(p.modality, (m.get(p.modality) || 0) + p.durationMin));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [weekItems]);

  const save = () => {
    if (!draft || !draft.title.trim()) return;
    const item: PlannedWorkout = { ...draft, id: draft.id || uid(), title: draft.title.trim() };
    onChange(draft.id ? plan.map((p) => (p.id === draft.id ? item : p)) : [...plan, item]);
    setDraft(null);
  };

  const remove = (id: string) => onChange(plan.filter((p) => p.id !== id));

  const copyLastWeek = () => {
    const prev = weekDays(addDays(start, -7));
    const src = visible.filter((p) => prev.includes(p.date));
    if (!src.length) return;
    const copies = src.map((p) => ({ ...p, id: uid(), date: addDays(p.date, 7), doneSessionId: null, doneAt: null }));
    onChange([...plan, ...copies]);
  };

  const applyTemplate = (id: string) => {
    const t = TEMPLATES.find((x) => x.id === id);
    if (t && draft) setDraft({ ...draft, modality: t.modality, title: t.title, durationMin: t.durationMin, exerciseIds: [...t.exerciseIds] });
  };

  return (
    <div className="lw2-page">
      <header className="lw2-page-head lw2-row-head">
        <div>
          <p className="lw2-eyebrow">Planner</p>
          <h1 className="lw2-title">Plan your week</h1>
          <p className="lw2-lede">{weekItems.length} {weekItems.length === 1 ? 'session' : 'sessions'} · {formatMinutes(totalMin)} planned</p>
        </div>
        <div className="lw2-toolbar">
          <select className="lw2-select" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Whose plan">
            <option value="me">My training</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            {students.length > 0 && <option value="all">Everyone</option>}
          </select>
          <div className="lw2-week-nav">
            <button type="button" className="lw2-icon-btn" onClick={() => setStart(addDays(start, -7))} aria-label="Previous week"><ChevronLeft size={18} /></button>
            <button type="button" className="lw2-btn lw2-btn-ghost" onClick={() => setStart(weekStart(today))}>
              {formatDay(days[0], { day: 'numeric', month: 'short' })} – {formatDay(days[6], { day: 'numeric', month: 'short' })}
            </button>
            <button type="button" className="lw2-icon-btn" onClick={() => setStart(addDays(start, 7))} aria-label="Next week"><ChevronRight size={18} /></button>
          </div>
          <button type="button" className="lw2-btn" onClick={copyLastWeek}><Copy size={15} /> Copy last week</button>
        </div>
      </header>

      {byDiscipline.length > 0 && (
        <div className="lw2-mix" aria-label="Time per discipline this week">
          {byDiscipline.map(([m, min]) => (
            <span key={m} className="lw2-mix-seg" style={{ flexGrow: min, background: disciplineColor(m) }} title={`${disciplineName(m)}: ${formatMinutes(min)}`} />
          ))}
        </div>
      )}
      {byDiscipline.length > 0 && (
        <p className="lw2-mix-legend">
          {byDiscipline.map(([m, min]) => (
            <span key={m}><span className="lw2-dot" style={{ background: disciplineColor(m) }} />{disciplineName(m)} {formatMinutes(min)}</span>
          ))}
        </p>
      )}

      <div className="lw2-week-grid">
        {days.map((d) => {
          const items = visible.filter((p) => p.date === d).sort((a, b) => (a.startTime || '99').localeCompare(b.startTime || '99'));
          return (
            <section key={d} className={`lw2-week-col ${d === today ? 'is-today' : ''} ${d === focusDay ? 'is-focus' : ''}`}>
              <header>
                <span className="lw2-day-name">{formatDay(d, { weekday: 'long' })}</span>
                <span className="lw2-day-num">{formatDay(d, { day: 'numeric', month: 'short' })}</span>
              </header>
              {items.length === 0 && <p className="lw2-muted lw2-rest">Rest day</p>}
              {items.map((p) => (
                <article key={p.id} className={`lw2-plan-card ${p.doneSessionId ? 'is-done' : ''}`} style={{ ['--c' as string]: disciplineColor(p.modality) }}>
                  <div className="lw2-plan-top">
                    <span className="lw2-chip">{disciplineName(p.modality)}</span>
                    {p.startTime && <span className="lw2-muted">{p.startTime}</span>}
                  </div>
                  <strong>{p.title}</strong>
                  <span className="lw2-muted">
                    {formatMinutes(p.durationMin)}{p.studentId ? ` · ${studentName(p.studentId) ?? 'Student'}` : ''}
                  </span>
                  {p.notes && <span className="lw2-note">{p.notes}</span>}
                  <div className="lw2-plan-actions">
                    {p.doneSessionId ? (
                      <span className="lw2-done"><Check size={14} /> Done</span>
                    ) : !p.studentId ? (
                      <button type="button" className="lw2-mini lw2-mini-primary" onClick={() => onStartPlanned(p)}><Play size={13} /> Start</button>
                    ) : (
                      <button type="button" className="lw2-mini" onClick={() => onChange(plan.map((x) => (x.id === p.id ? { ...x, doneSessionId: 'coached', doneAt: new Date().toISOString() } : x)))}><Check size={13} /> Mark done</button>
                    )}
                    <button type="button" className="lw2-mini" onClick={() => setDraft({ ...p })} aria-label="Edit"><Pencil size={13} /></button>
                    <button type="button" className="lw2-mini" onClick={() => remove(p.id)} aria-label="Delete"><Trash2 size={13} /></button>
                  </div>
                </article>
              ))}
              <button type="button" className="lw2-add" onClick={() => setDraft(blankDraft(d, who !== 'me' && who !== 'all' ? who : null))}>
                <Plus size={15} /> Add
              </button>
            </section>
          );
        })}
      </div>

      {draft && (
        <div className="lw2-modal-backdrop" role="presentation" onClick={() => setDraft(null)}>
          <div className="lw2-modal" role="dialog" aria-modal="true" aria-label="Plan a session" onClick={(e) => e.stopPropagation()}>
            <header className="lw2-modal-head">
              <h2 className="lw2-h2">{draft.id ? 'Edit session' : 'Plan a session'}</h2>
              <button type="button" className="lw2-icon-btn" onClick={() => setDraft(null)} aria-label="Close"><X size={18} /></button>
            </header>

            <label className="lw2-field"><span>Start from a template</span>
              <select className="lw2-select" defaultValue="" onChange={(e) => applyTemplate(e.target.value)}>
                <option value="" disabled>Choose a ready-made session…</option>
                {DISCIPLINES.map((d) => (
                  <optgroup key={d.slug} label={d.name}>
                    {TEMPLATES.filter((t) => t.modality === d.slug).map((t) => <option key={t.id} value={t.id}>{t.title} ({t.durationMin} min)</option>)}
                  </optgroup>
                ))}
              </select>
            </label>

            <div className="lw2-field"><span>Discipline</span>
              <div className="lw2-chip-row">
                {DISCIPLINES.map((d) => (
                  <button type="button" key={d.slug} className={`lw2-chip lw2-chip-btn ${draft.modality === d.slug ? 'is-on' : ''}`} style={{ ['--c' as string]: d.color }} onClick={() => setDraft({ ...draft, modality: d.slug })}>{d.name}</button>
                ))}
              </div>
            </div>

            <label className="lw2-field"><span>Title</span>
              <input className="lw2-input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </label>

            <div className="lw2-field-row">
              <label className="lw2-field"><span>Day</span>
                <input className="lw2-input" type="date" value={draft.date} onChange={(e) => e.target.value && setDraft({ ...draft, date: e.target.value })} />
              </label>
              <label className="lw2-field"><span>Time</span>
                <input className="lw2-input" type="time" value={draft.startTime || ''} onChange={(e) => setDraft({ ...draft, startTime: e.target.value })} />
              </label>
              <label className="lw2-field"><span>Minutes</span>
                <input className="lw2-input" type="number" min={5} max={300} step={5} value={draft.durationMin} onChange={(e) => setDraft({ ...draft, durationMin: Math.max(5, Number(e.target.value) || 0) })} />
              </label>
            </div>

            <label className="lw2-field"><span>For</span>
              <select className="lw2-select" value={draft.studentId || ''} onChange={(e) => setDraft({ ...draft, studentId: e.target.value || null })}>
                <option value="">Me</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>

            {draft.exerciseIds.length > 0 && (
              <div className="lw2-field"><span>Exercises</span>
                <div className="lw2-chip-row">
                  {draft.exerciseIds.map((id) => exerciseMap[id] && (
                    <span key={id} className="lw2-chip lw2-chip-plain">
                      {exerciseMap[id].name}
                      <button type="button" aria-label={`Remove ${exerciseMap[id].name}`} onClick={() => setDraft({ ...draft, exerciseIds: draft.exerciseIds.filter((x) => x !== id) })}><X size={12} /></button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <label className="lw2-field"><span>Notes</span>
              <textarea className="lw2-input" rows={2} value={draft.notes || ''} placeholder="Focus, target weights, how you felt…" onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            </label>

            <footer className="lw2-modal-foot">
              <button type="button" className="lw2-btn" onClick={() => setDraft(null)}>Cancel</button>
              <button type="button" className="lw2-btn lw2-btn-primary" onClick={save} disabled={!draft.title.trim()}>Save to plan</button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
