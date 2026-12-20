import React, { useEffect, useState } from 'react';
import { Check, Clock, Lock, Minus, Pause, Play, Plus, RotateCcw, Timer, Trash2, Unlock } from 'lucide-react';
import type { Exercise, LohitWorldSettings, SessionExerciseEntry, WorkoutSession } from '../types';
import { calculateSessionKcal, formatDuration, toDateKey } from '../utils/metrics';
import { useWakeLock } from '../utils/useWakeLock';

interface SessionViewProps {
  title: string;
  entries: SessionExerciseEntry[];
  startedAt: number | null;
  exerciseMap: Record<string, Exercise>;
  settings: LohitWorldSettings;
  onTitleChange: (t: string) => void;
  onUpdateEntries: (next: SessionExerciseEntry[]) => void;
  onCompleteSession: (session: WorkoutSession) => void;
  onDiscard: () => void;
  onNavigate: (path: string) => void;
}

export function SessionView({
  title,
  entries,
  startedAt,
  exerciseMap,
  settings,
  onTitleChange,
  onUpdateEntries,
  onCompleteSession,
  onDiscard,
  onNavigate,
}: SessionViewProps) {
  const [keepAwake, setKeepAwake] = useState(true);
  const wake = useWakeLock(keepAwake && entries.length > 0);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Rest countdown timer
  const [restSec, setRestSec] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  // Finish sRPE modal
  const [showFinish, setShowFinish] = useState(false);
  const [rpe, setRpe] = useState(7);

  useEffect(() => {
    if (!startedAt) {
      setElapsedSec(0);
      return;
    }
    const tick = () => setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  useEffect(() => {
    if (!restRunning || restSec <= 0) {
      if (restSec <= 0) setRestRunning(false);
      return;
    }
    const id = window.setInterval(() => setRestSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [restRunning, restSec]);

  const startRest = (seconds: number) => {
    setRestSec(seconds);
    setRestRunning(true);
  };

  const toggleSetDone = (eIdx: number, sIdx: number) => {
    const next = entries.map((en, i) => {
      if (i !== eIdx) return en;
      const sets = en.sets.map((st, j) => (j === sIdx ? { ...st, done: !st.done } : st));
      return { ...en, sets };
    });
    onUpdateEntries(next);
    if (!entries[eIdx].sets[sIdx].done) {
      startRest(90);
    }
  };

  const updateSetField = (eIdx: number, sIdx: number, field: 'weightKg' | 'reps' | 'rir', val: number) => {
    const next = entries.map((en, i) => {
      if (i !== eIdx) return en;
      const sets = en.sets.map((st, j) => (j === sIdx ? { ...st, [field]: Math.max(0, val) } : st));
      return { ...en, sets };
    });
    onUpdateEntries(next);
  };

  const addSet = (eIdx: number) => {
    const prev = entries[eIdx].sets[entries[eIdx].sets.length - 1];
    const next = entries.map((en, i) =>
      i !== eIdx
        ? en
        : {
            ...en,
            sets: [
              ...en.sets,
              { id: `${Date.now()}-${Math.random()}`, weightKg: prev?.weightKg ?? 20, reps: prev?.reps ?? 8, rir: prev?.rir ?? 2, done: false },
            ],
          }
    );
    onUpdateEntries(next);
  };

  const removeEntry = (eIdx: number) => {
    onUpdateEntries(entries.filter((_, i) => i !== eIdx));
  };

  const durationMin = Math.max(1, Math.round(elapsedSec / 60));
  const mets = entries.map((e) => exerciseMap[e.exerciseId]?.met ?? 4.5);
  const avgMet = mets.length ? mets.reduce((a, b) => a + b, 0) / mets.length : 4.5;
  const kcal = calculateSessionKcal(avgMet, settings.weightKg, durationMin);
  const strengthCount = entries.filter((e) => (exerciseMap[e.exerciseId]?.loadBucket || 'strength') === 'strength').length;
  const loadBucket = strengthCount >= entries.length / 2 ? 'strength' : 'cardio';

  const handleConfirmFinish = () => {
    const session: WorkoutSession = {
      id: `sess-${Date.now()}`,
      title: title.trim() || 'Workout Session',
      date: toDateKey(),
      completedAt: new Date().toISOString(),
      durationMin,
      sessionRpe: rpe,
      srpeLoadAu: durationMin * rpe,
      loadBucket,
      avgMet: Number(avgMet.toFixed(1)),
      grossKcal: kcal.gross,
      netKcal: kcal.net,
      effectiveKcal: kcal.effective,
      entries,
    };
    setShowFinish(false);
    onCompleteSession(session);
  };

  if (entries.length === 0) {
    return (
      <div className="lw-card" style={{ maxWidth: 560, margin: '48px auto', textAlign: 'center', padding: 40 }}>
        <div className="lw-eyebrow">Active Session</div>
        <h1 className="lw-h2" style={{ marginTop: 8 }}>No workout running right now</h1>
        <p className="lw-muted" style={{ marginTop: 8 }}>
          Open any exercise in the catalog and press <strong>Add to Active Session</strong>, or launch a template from the Hub.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 20 }}>
          <button type="button" className="lw-btn lw-btn-primary" onClick={() => onNavigate('/workout/exercises')}>
            Browse Exercises
          </button>
          <button type="button" className="lw-btn" onClick={() => onNavigate('/workout/goals')}>
            Goal Templates
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 920, margin: '0 auto' }}>
      {/* Top Bar */}
      <div className="lw-card" style={{ padding: 20, marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <input
            className="lw-input"
            style={{ maxWidth: 340, fontFamily: 'var(--lw-font-display)', fontWeight: 700, fontSize: 18 }}
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            aria-label="Session title"
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="lw-pill lw-mono" style={{ minHeight: 34, padding: '0 12px' }}>
              <Clock size={13} /> {formatDuration(elapsedSec)}
            </span>
            <button
              type="button"
              className={`lw-icon-btn ${wake.active ? 'is-active' : ''}`}
              onClick={() => setKeepAwake((v) => !v)}
              title="Keep screen awake during workout"
            >
              {wake.active ? <Lock size={13} /> : <Unlock size={13} />}
              {wake.active ? 'Screen On' : 'Wake Off'}
            </button>
            <button type="button" className="lw-btn lw-btn-primary" onClick={() => setShowFinish(true)}>
              Finish &amp; Log
            </button>
          </div>
        </div>

        {/* Rest Timer Strip */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--lw-border)', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Timer size={16} style={{ color: restRunning ? 'var(--lw-accent-bright)' : 'var(--lw-text-3)' }} />
            <span className="lw-mono" style={{ fontSize: 20, fontWeight: 700, minWidth: 64 }}>
              {formatDuration(restSec)}
            </span>
            <span className="lw-dim" style={{ fontSize: 11 }}>Rest Timer</span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[60, 90, 120, 180].map((s) => (
              <button key={s} type="button" className="lw-btn lw-btn-sm" onClick={() => startRest(s)}>
                {s}s
              </button>
            ))}
            <button type="button" className="lw-btn lw-btn-sm" onClick={() => setRestSec((s) => s + 15)}>+15s</button>
            <button type="button" className="lw-btn lw-btn-sm" onClick={() => setRestRunning((r) => !r)} aria-label="Toggle rest timer">
              {restRunning ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button type="button" className="lw-btn lw-btn-sm lw-btn-ghost" onClick={() => { setRestRunning(false); setRestSec(0); }} aria-label="Reset rest timer">
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Exercise Entries */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {entries.map((entry, eIdx) => {
          const ex = exerciseMap[entry.exerciseId];
          if (!ex) return null;
          return (
            <div key={entry.exerciseId + eIdx} className="lw-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <button
                  type="button"
                  onClick={() => onNavigate(`/workout/exercise/${ex.id}`)}
                  style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left' }}
                >
                  <div className="lw-h3">{ex.name}</div>
                  <div className="lw-dim lw-mono" style={{ fontSize: 11 }}>Tempo {ex.tempo} · Tap to open 3D</div>
                </button>
                <button type="button" className="lw-icon-btn" onClick={() => removeEntry(eIdx)} aria-label="Remove exercise">
                  <Trash2 size={14} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {entry.sets.map((st, sIdx) => (
                  <div
                    key={st.id}
                    className="lw-set-row"
                    style={{ opacity: st.done ? 0.65 : 1 }}
                  >
                    <span className="lw-mono lw-dim" style={{ fontSize: 12, textAlign: 'center' }}>#{sIdx + 1}</span>
                    <div>
                      <span className="lw-dim" style={{ fontSize: 9, display: 'block' }}>KG</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <button type="button" className="lw-icon-btn" style={{ minWidth: 28, height: 34, padding: 0 }} onClick={() => updateSetField(eIdx, sIdx, 'weightKg', st.weightKg - 2.5)} aria-label="Decrease weight"><Minus size={11} /></button>
                        <input className="lw-input lw-mono" style={{ minHeight: 34, padding: '4px 6px', textAlign: 'center' }} type="number" step={0.5} value={st.weightKg} onChange={(e) => updateSetField(eIdx, sIdx, 'weightKg', Number(e.target.value))} />
                        <button type="button" className="lw-icon-btn" style={{ minWidth: 28, height: 34, padding: 0 }} onClick={() => updateSetField(eIdx, sIdx, 'weightKg', st.weightKg + 2.5)} aria-label="Increase weight"><Plus size={11} /></button>
                      </div>
                    </div>
                    <div>
                      <span className="lw-dim" style={{ fontSize: 9, display: 'block' }}>REPS</span>
                      <input className="lw-input lw-mono" style={{ minHeight: 34, textAlign: 'center' }} type="number" value={st.reps} onChange={(e) => updateSetField(eIdx, sIdx, 'reps', Number(e.target.value))} />
                    </div>
                    <div className="lw-set-rir">
                      <span className="lw-dim" style={{ fontSize: 9, display: 'block' }}>RIR</span>
                      <input className="lw-input lw-mono" style={{ minHeight: 34, textAlign: 'center' }} type="number" min={0} max={5} value={st.rir} onChange={(e) => updateSetField(eIdx, sIdx, 'rir', Number(e.target.value))} />
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSetDone(eIdx, sIdx)}
                      aria-label="Mark set complete"
                      style={{
                        width: 48,
                        height: 44,
                        borderRadius: 10,
                        border: st.done ? '1px solid #10b981' : '1px solid var(--lw-border-strong)',
                        background: st.done ? 'rgba(16,185,129,0.2)' : 'var(--lw-surface-2)',
                        color: st.done ? '#34d399' : 'var(--lw-text-2)',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <Check size={16} />
                    </button>
                  </div>
                ))}
              </div>

              <button type="button" className="lw-btn lw-btn-sm lw-btn-ghost" style={{ marginTop: 10 }} onClick={() => addSet(eIdx)}>
                <Plus size={13} /> Add Set
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18 }}>
        <button type="button" className="lw-btn lw-btn-ghost" onClick={() => onNavigate('/workout/exercises')}>
          <Plus size={14} /> Add Exercise
        </button>
        <button type="button" className="lw-btn lw-btn-ghost" style={{ color: '#f87171' }} onClick={onDiscard}>
          Discard Session
        </button>
      </div>

      {/* Finish sRPE Modal */}
      {showFinish && (
        <div className="lw-overlay" onClick={() => setShowFinish(false)}>
          <div className="lw-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="lw-modal-body" style={{ padding: 24 }}>
              <div className="lw-eyebrow">Session Complete</div>
              <h2 className="lw-h2" style={{ marginTop: 4 }}>Rate overall effort (sRPE)</h2>
              <p className="lw-muted" style={{ fontSize: 12.5, marginTop: 6 }}>
                How hard was the whole workout on the 1–10 Borg CR-10 scale?
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, marginTop: 16 }}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`lw-btn lw-mono ${rpe === n ? 'lw-btn-primary' : ''}`}
                    style={{ minHeight: 44 }}
                    onClick={() => setRpe(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <div className="lw-grid-2" style={{ marginTop: 18 }}>
                <div className="lw-stat-box">
                  <div className="lw-stat-label">sRPE Load</div>
                  <div className="lw-stat-value lw-mono">{durationMin * rpe} AU</div>
                  <div className="lw-stat-sub">{durationMin} min × RPE {rpe}</div>
                </div>
                <div className="lw-stat-box">
                  <div className="lw-stat-label">Effective Burn (72%)</div>
                  <div className="lw-stat-value lw-mono">{kcal.effective} kcal</div>
                  <div className="lw-stat-sub">Net {kcal.net} · Gross {kcal.gross}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                <button type="button" className="lw-btn lw-btn-primary lw-btn-lg" style={{ flex: 1 }} onClick={handleConfirmFinish}>
                  Save &amp; Sync
                </button>
                <button type="button" className="lw-btn lw-btn-lg" onClick={() => setShowFinish(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
