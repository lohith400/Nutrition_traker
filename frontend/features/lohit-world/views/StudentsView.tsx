import { useState } from 'react';
import { CalendarPlus, Pencil, Plus, Trash2, UserRound, X } from 'lucide-react';
import type { DifficultyLevel, ModalitySlug, PlannedWorkout, Student } from '../types';
import { DISCIPLINES, disciplineColor, disciplineName, formatDay, formatMinutes, todayIso, uid } from '../utils/planner';

interface StudentsViewProps {
  students: Student[];
  plan: PlannedWorkout[];
  onChange: (next: Student[]) => void;
  onNavigate: (path: string) => void;
}

const LEVELS: DifficultyLevel[] = ['beginner', 'intermediate', 'advanced'];
const empty = (): Student => ({ id: '', name: '', goal: '', level: 'beginner', focus: [], notes: '', createdAt: '' });

export function StudentsView({ students, plan, onChange, onNavigate }: StudentsViewProps) {
  const [selected, setSelected] = useState<string | null>(students[0]?.id ?? null);
  const [draft, setDraft] = useState<Student | null>(null);
  const today = todayIso();
  const current = students.find((s) => s.id === selected) || null;

  const save = () => {
    if (!draft || !draft.name.trim()) return;
    if (draft.id) {
      onChange(students.map((s) => (s.id === draft.id ? { ...draft, name: draft.name.trim() } : s)));
    } else {
      const s = { ...draft, id: uid(), name: draft.name.trim(), createdAt: new Date().toISOString() };
      onChange([...students, s]);
      setSelected(s.id);
    }
    setDraft(null);
  };

  const remove = (id: string) => {
    if (!window.confirm('Remove this student? Their planned sessions stay in the planner.')) return;
    onChange(students.filter((s) => s.id !== id));
    setSelected(null);
  };

  const sessionsFor = (id: string) => plan.filter((p) => p.studentId === id);
  const upcoming = current ? sessionsFor(current.id).filter((p) => p.date >= today).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const past = current ? sessionsFor(current.id).filter((p) => p.date < today) : [];

  return (
    <div className="lw2-page">
      <header className="lw2-page-head lw2-row-head">
        <div>
          <p className="lw2-eyebrow">Coaching</p>
          <h1 className="lw2-title">Your students</h1>
          <p className="lw2-lede">Keep each student's goal and notes, and plan their sessions next to yours.</p>
        </div>
        <button type="button" className="lw2-btn lw2-btn-primary" onClick={() => setDraft(empty())}><Plus size={16} /> Add student</button>
      </header>

      {students.length === 0 ? (
        <div className="lw2-card lw2-empty">
          <UserRound size={28} />
          <h2 className="lw2-h2">No students yet</h2>
          <p className="lw2-muted">Add the people you coach. You can then plan their sessions in the planner and see them on your Today screen.</p>
          <button type="button" className="lw2-btn lw2-btn-primary" onClick={() => setDraft(empty())}><Plus size={16} /> Add your first student</button>
        </div>
      ) : (
        <section className="lw2-students">
          <ul className="lw2-card lw2-roster">
            {students.map((s) => {
              const next = sessionsFor(s.id).filter((p) => p.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
              return (
                <li key={s.id}>
                  <button type="button" className={s.id === selected ? 'is-on' : ''} onClick={() => setSelected(s.id)}>
                    <span className="lw2-avatar">{s.name.slice(0, 1).toUpperCase()}</span>
                    <span className="lw2-roster-main">
                      <strong>{s.name}</strong>
                      <span className="lw2-muted">{next ? `Next: ${formatDay(next.date)} · ${next.title}` : 'Nothing planned'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {current && (
            <article className="lw2-card lw2-student">
              <header className="lw2-row-head">
                <div>
                  <h2 className="lw2-h2">{current.name}</h2>
                  <p className="lw2-muted">{current.level[0].toUpperCase() + current.level.slice(1)}{current.goal ? ` · ${current.goal}` : ''}</p>
                </div>
                <div className="lw2-toolbar">
                  <button type="button" className="lw2-btn lw2-btn-primary" onClick={() => onNavigate(`/workout/plan?add=${today}&student=${current.id}`)}><CalendarPlus size={15} /> Plan a session</button>
                  <button type="button" className="lw2-icon-btn" onClick={() => setDraft({ ...current })} aria-label="Edit student"><Pencil size={16} /></button>
                  <button type="button" className="lw2-icon-btn" onClick={() => remove(current.id)} aria-label="Remove student"><Trash2 size={16} /></button>
                </div>
              </header>
              {current.focus.length > 0 && (
                <div className="lw2-chip-row">
                  {current.focus.map((f) => <span key={f} className="lw2-chip" style={{ ['--c' as string]: disciplineColor(f) }}>{disciplineName(f)}</span>)}
                </div>
              )}
              {current.notes && <p className="lw2-note">{current.notes}</p>}

              <h3 className="lw2-h3">Upcoming</h3>
              {upcoming.length === 0 && <p className="lw2-muted">Nothing planned yet.</p>}
              <ul className="lw2-rows">
                {upcoming.map((p) => (
                  <li key={p.id}>
                    <span className="lw2-dot" style={{ background: disciplineColor(p.modality) }} />
                    <span><strong>{formatDay(p.date, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>{p.startTime ? ` ${p.startTime}` : ''} · {p.title}</span>
                    <span className="lw2-muted">{formatMinutes(p.durationMin)}</span>
                  </li>
                ))}
              </ul>
              <p className="lw2-muted">{past.filter((p) => p.doneSessionId).length} of {past.length} past sessions marked done.</p>
            </article>
          )}
        </section>
      )}

      {draft && (
        <div className="lw2-modal-backdrop" role="presentation" onClick={() => setDraft(null)}>
          <div className="lw2-modal" role="dialog" aria-modal="true" aria-label="Student details" onClick={(e) => e.stopPropagation()}>
            <header className="lw2-modal-head">
              <h2 className="lw2-h2">{draft.id ? 'Edit student' : 'Add student'}</h2>
              <button type="button" className="lw2-icon-btn" onClick={() => setDraft(null)} aria-label="Close"><X size={18} /></button>
            </header>
            <label className="lw2-field"><span>Name</span>
              <input className="lw2-input" autoFocus value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </label>
            <label className="lw2-field"><span>Goal</span>
              <input className="lw2-input" value={draft.goal} placeholder="e.g. First pull-up, lose 5 kg, run 10 km" onChange={(e) => setDraft({ ...draft, goal: e.target.value })} />
            </label>
            <div className="lw2-field"><span>Level</span>
              <div className="lw2-seg">
                {LEVELS.map((l) => <button key={l} type="button" className={draft.level === l ? 'is-on' : ''} onClick={() => setDraft({ ...draft, level: l })}>{l[0].toUpperCase() + l.slice(1)}</button>)}
              </div>
            </div>
            <div className="lw2-field"><span>Focus</span>
              <div className="lw2-chip-row">
                {DISCIPLINES.map((d) => {
                  const on = draft.focus.includes(d.slug);
                  const toggle = (s: ModalitySlug) => setDraft({ ...draft, focus: on ? draft.focus.filter((x) => x !== s) : [...draft.focus, s] });
                  return <button type="button" key={d.slug} className={`lw2-chip lw2-chip-btn ${on ? 'is-on' : ''}`} style={{ ['--c' as string]: d.color }} onClick={() => toggle(d.slug)}>{d.name}</button>;
                })}
              </div>
            </div>
            <label className="lw2-field"><span>Notes</span>
              <textarea className="lw2-input" rows={3} value={draft.notes} placeholder="Injuries, schedule, what motivates them…" onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            </label>
            <footer className="lw2-modal-foot">
              <button type="button" className="lw2-btn" onClick={() => setDraft(null)}>Cancel</button>
              <button type="button" className="lw2-btn lw2-btn-primary" onClick={save} disabled={!draft.name.trim()}>Save</button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
