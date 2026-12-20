import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Edit3,
  Eye,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import type { Exercise, GoalKey, LohitWorldSettings } from '../types';
import { SUB_MUSCLES } from '../data/anatomy';
import { MODALITY_MAP } from '../data/modalities';
import { Stage3D, type CameraPreset } from '../components/Stage3D';
import { Stage3DErrorBoundary } from '../components/Stage3DErrorBoundary';

interface ExerciseStudioViewProps {
  exercise: Exercise;
  exerciseMap: Record<string, Exercise>;
  settings: LohitWorldSettings;
  onNavigate: (path: string) => void;
  onAddToSession: (exerciseId: string) => void;
  onSaveOverride: (id: string, patch: Partial<Exercise>) => void;
}

const CAMERA_BTNS: { id: CameraPreset; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'threeQuarter', label: '3/4' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
  { id: 'top', label: 'Top' },
];

export function ExerciseStudioView({
  exercise,
  exerciseMap,
  settings,
  onNavigate,
  onAddToSession,
  onSaveOverride,
}: ExerciseStudioViewProps) {
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [progress, setProgress] = useState(0);
  const [xray, setXray] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(exercise.defaultCamera || 'threeQuarter');
  const [cameraNonce, setCameraNonce] = useState(0);
  const [tab, setTab] = useState<'steps' | 'mistakes' | 'ladder' | 'prescriptions'>('steps');
  const [addedToast, setAddedToast] = useState(false);

  // Trainer inline edit state
  const [editing, setEditing] = useState(false);
  const [draftPurpose, setDraftPurpose] = useState(exercise.purpose);
  const [draftTempo, setDraftTempo] = useState(exercise.tempo);
  const [draftBreathing, setDraftBreathing] = useState(exercise.breathing);
  const [draftSteps, setDraftSteps] = useState(exercise.steps);

  useEffect(() => {
    setProgress(0);
    setPlaying(true);
    setCameraPreset(exercise.defaultCamera || 'threeQuarter');
    setCameraNonce((n) => n + 1);
    setEditing(false);
    setDraftPurpose(exercise.purpose);
    setDraftTempo(exercise.tempo);
    setDraftBreathing(exercise.breathing);
    setDraftSteps(exercise.steps);
  }, [exercise.id, exercise.defaultCamera, exercise.purpose, exercise.tempo, exercise.breathing, exercise.steps]);

  // Active step index based on progress
  let activeStepIdx = 0;
  for (let i = 0; i < exercise.steps.length; i++) {
    if (progress >= exercise.steps[i].t - 0.03) activeStepIdx = i;
  }

  const jumpToStep = (t: number) => {
    setPlaying(false);
    setProgress(Math.max(0, Math.min(1, t)));
  };

  const handleAdd = () => {
    onAddToSession(exercise.id);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 1800);
  };

  const handleSaveEdit = () => {
    onSaveOverride(exercise.id, {
      purpose: draftPurpose,
      tempo: draftTempo,
      breathing: draftBreathing,
      steps: draftSteps,
    });
    setEditing(false);
  };

  const primaryMod = exercise.modalities[0];
  const prescriptionKeys = Object.keys(exercise.prescriptions) as GoalKey[];
  const [goalTab, setGoalTab] = useState<GoalKey>(prescriptionKeys[0] || 'hypertrophy');
  const activeGoal = exercise.prescriptions[goalTab] || (prescriptionKeys[0] ? exercise.prescriptions[prescriptionKeys[0]] : undefined);

  return (
    <div className="lw-studio-shell">
      {/* LEFT: Fixed 3D Stage */}
      <div className="lw-studio-stage-col">
        <div className="lw-stage-wrap">
          <div className="lw-stage-hud-top">
            <div className="lw-stage-hud-group">
              {CAMERA_BTNS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`lw-hud-btn ${cameraPreset === c.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setCameraPreset(c.id);
                    setCameraNonce((n) => n + 1);
                  }}
                >
                  {c.label}
                </button>
              ))}
              <button
                type="button"
                className="lw-hud-btn"
                aria-label="Reset camera"
                onClick={() => {
                  setCameraPreset(exercise.defaultCamera || 'threeQuarter');
                  setCameraNonce((n) => n + 1);
                }}
              >
                <RotateCcw size={13} />
              </button>
            </div>
            <div className="lw-stage-hud-group">
              <button
                type="button"
                className={`lw-hud-btn ${xray ? 'is-active' : ''}`}
                onClick={() => setXray((v) => !v)}
              >
                <Eye size={13} /> X-Ray
              </button>
            </div>
          </div>

          <Stage3DErrorBoundary>
            <Stage3D
              exercise={exercise}
              progress={progress}
              playing={playing}
              speed={speed}
              xray={xray}
              theme={settings.theme}
              cameraPreset={cameraPreset}
              cameraNonce={cameraNonce}
              customAvatarUrl={settings.customAvatarUrl}
              onProgressTick={setProgress}
            />
          </Stage3DErrorBoundary>

          <div className="lw-stage-legend lw-hide-sm">
            <span><span className="lw-dot" style={{ background: '#ef4444' }} />Prime</span>
            <span><span className="lw-dot" style={{ background: '#f59e0b' }} />Synergist</span>
            <span><span className="lw-dot" style={{ background: '#22d3ee' }} />Stabilizer</span>
            <span style={{ color: '#7a7a88' }}>· Drag to orbit</span>
          </div>
        </div>

        {/* Playback & Step Scrubber */}
        <div className="lw-stage-controls">
          <div className="lw-scrubber-row">
            <button
              type="button"
              className="lw-btn lw-btn-primary lw-btn-sm"
              style={{ minWidth: 44, minHeight: 38 }}
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause animation' : 'Play animation'}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.005}
              value={progress}
              aria-label="Animation timeline scrubber"
              className="lw-range"
              onChange={(e) => {
                setPlaying(false);
                setProgress(Number(e.target.value));
              }}
            />
            <div style={{ display: 'inline-flex', gap: 4 }}>
              {[0.25, 0.5, 1].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  className={`lw-hud-btn ${speed === sp ? 'is-active' : ''}`}
                  style={{ minHeight: 34, padding: '0 8px' }}
                  onClick={() => setSpeed(sp)}
                >
                  {sp}x
                </button>
              ))}
            </div>
          </div>

          <div className="lw-step-strip">
            {exercise.steps.map((st, idx) => (
              <button
                key={st.phase + idx}
                type="button"
                className={`lw-step-pill ${idx === activeStepIdx ? 'is-active' : ''}`}
                onClick={() => jumpToStep(st.t)}
              >
                <div className="lw-mono" style={{ fontSize: 10, color: 'var(--lw-accent-bright)', fontWeight: 700 }}>
                  STEP {st.phase}
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {st.title}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT: Scrollable 9-Part Coaching Playbook */}
      <div className="lw-studio-panel-col">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div className="lw-crumbs">
            <button type="button" className="lw-crumb-btn" onClick={() => onNavigate('/workout')}>Hub</button>
            <ChevronRight size={12} />
            {primaryMod && (
              <>
                <button type="button" className="lw-crumb-btn" onClick={() => onNavigate(`/workout/modality/${primaryMod}`)}>
                  {MODALITY_MAP[primaryMod]?.shortName}
                </button>
                <ChevronRight size={12} />
              </>
            )}
            <button type="button" className="lw-crumb-btn" style={{ textTransform: 'capitalize' }} onClick={() => onNavigate(`/workout/anatomy/${exercise.region}`)}>
              {exercise.region}
            </button>
          </div>

          <button
            type="button"
            className={`lw-icon-btn ${editing ? 'is-active' : ''}`}
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? <X size={13} /> : <Edit3 size={13} />} {editing ? 'Cancel' : 'Trainer Edit'}
          </button>
        </div>

        <h1 className="lw-h1" style={{ marginTop: 14, fontSize: 'clamp(24px, 2.5vw, 34px)' }}>{exercise.name}</h1>
        {exercise.subtitle && <div className="lw-muted" style={{ marginTop: 4, fontSize: 13 }}>{exercise.subtitle}</div>}

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
          <span className="lw-pill lw-mono" style={{ textTransform: 'capitalize' }}>{exercise.difficulty}</span>
          <span className="lw-pill lw-mono" style={{ textTransform: 'capitalize' }}>{exercise.mechanic}</span>
          <span className="lw-pill lw-mono" style={{ textTransform: 'capitalize' }}>{exercise.force}</span>
          <span className="lw-pill lw-mono">{exercise.met} MET</span>
          <span className="lw-pill lw-mono">Tempo {exercise.tempo}</span>
        </div>

        {/* Inline Trainer Edit Drawer */}
        {editing ? (
          <div className="lw-card" style={{ marginTop: 18, borderColor: 'var(--lw-accent-border)' }}>
            <div className="lw-eyebrow" style={{ marginBottom: 12 }}>Trainer Override Editor</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="lw-label">Why Do This (Purpose)</label>
                <textarea className="lw-textarea" value={draftPurpose} onChange={(e) => setDraftPurpose(e.target.value)} />
              </div>
              <div className="lw-grid-2">
                <div>
                  <label className="lw-label">Default Tempo</label>
                  <input className="lw-input lw-mono" value={draftTempo} onChange={(e) => setDraftTempo(e.target.value)} />
                </div>
                <div>
                  <label className="lw-label">Breathing Cue</label>
                  <input className="lw-input" value={draftBreathing} onChange={(e) => setDraftBreathing(e.target.value)} />
                </div>
              </div>
              {draftSteps.map((st, i) => (
                <div key={st.phase + i}>
                  <label className="lw-label">Step {st.phase}: {st.title}</label>
                  <textarea
                    className="lw-textarea"
                    style={{ minHeight: 58 }}
                    value={st.cue}
                    onChange={(e) => {
                      const next = [...draftSteps];
                      next[i] = { ...next[i], cue: e.target.value };
                      setDraftSteps(next);
                    }}
                  />
                </div>
              ))}
              <button type="button" className="lw-btn lw-btn-primary" onClick={handleSaveEdit}>
                <Check size={14} /> Save Trainer Changes
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* 1. Why Do This */}
            <div className="lw-card" style={{ marginTop: 18, padding: 16, background: 'var(--lw-surface)' }}>
              <div className="lw-eyebrow" style={{ marginBottom: 6 }}>Why Do This</div>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>{exercise.purpose}</p>
            </div>

            {/* 2. Anatomical Role Map */}
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <span className="lw-dim lw-mono" style={{ fontSize: 10, width: 66 }}>PRIME</span>
                {exercise.muscles.prime.map((m) => (
                  <span key={m} className="lw-pill lw-pill-accent">{SUB_MUSCLES[m]?.name || m}</span>
                ))}
              </div>
              {exercise.muscles.synergist.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  <span className="lw-dim lw-mono" style={{ fontSize: 10, width: 66 }}>SYNERGIST</span>
                  {exercise.muscles.synergist.map((m) => (
                    <span key={m} className="lw-pill lw-pill-amber">{SUB_MUSCLES[m]?.name || m}</span>
                  ))}
                </div>
              )}
              {exercise.muscles.stabilizer.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  <span className="lw-dim lw-mono" style={{ fontSize: 10, width: 66 }}>STABILIZER</span>
                  {exercise.muscles.stabilizer.map((m) => (
                    <span key={m} className="lw-pill lw-pill-cyan">{SUB_MUSCLES[m]?.name || m}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Tabs */}
            <div style={{ marginTop: 22 }}>
              <div className="lw-tabs">
                <button type="button" className={`lw-tab ${tab === 'steps' ? 'is-active' : ''}`} onClick={() => setTab('steps')}>
                  Steps ({exercise.steps.length})
                </button>
                <button type="button" className={`lw-tab ${tab === 'mistakes' ? 'is-active' : ''}`} onClick={() => setTab('mistakes')}>
                  Mistakes
                </button>
                <button type="button" className={`lw-tab ${tab === 'ladder' ? 'is-active' : ''}`} onClick={() => setTab('ladder')}>
                  Progressions
                </button>
                <button type="button" className={`lw-tab ${tab === 'prescriptions' ? 'is-active' : ''}`} onClick={() => setTab('prescriptions')}>
                  Sets &amp; Reps
                </button>
              </div>
            </div>

            {tab === 'steps' && (
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {exercise.setup.length > 0 && (
                  <div style={{ padding: '12px 14px', borderRadius: 10, border: '1px solid var(--lw-border)', background: 'var(--lw-bg-elev)' }}>
                    <div className="lw-mono lw-dim" style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>
                      Setup Checklist · {exercise.equipment.join(', ')}
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--lw-text-2)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {exercise.setup.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                  </div>
                )}

                {exercise.steps.map((st, idx) => (
                  <button
                    key={st.phase + idx}
                    type="button"
                    onClick={() => jumpToStep(st.t)}
                    className="lw-card-interactive"
                    style={{
                      padding: '14px 16px',
                      borderColor: idx === activeStepIdx ? 'var(--lw-accent-bright)' : undefined,
                      background: idx === activeStepIdx ? 'var(--lw-accent-soft)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span className="lw-mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--lw-accent-bright)' }}>
                        STEP {st.phase} · {st.title}
                      </span>
                      <span className="lw-mono lw-dim" style={{ fontSize: 10 }}>Jump 3D</span>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--lw-text-2)', lineHeight: 1.5 }}>{st.cue}</div>
                  </button>
                ))}

                <div style={{ padding: '12px 14px', borderRadius: 10, border: '1px solid var(--lw-border)', background: 'var(--lw-bg-elev)', fontSize: 12.5 }}>
                  <strong style={{ color: 'var(--lw-text)' }}>Breathing &amp; Bracing: </strong>
                  <span className="lw-muted">{exercise.breathing}</span>
                </div>

                {exercise.valsalvaWarning && (
                  <div style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(245,158,11,0.35)', background: 'rgba(245,158,11,0.08)', fontSize: 12, display: 'flex', gap: 8, alignItems: 'flex-start', color: '#fcd34d' }}>
                    <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>Valsalva note: on heavy spinal loads, avoid prolonged breath-holding if hypertensive or dizzy; exhale smoothly through exertion.</span>
                  </div>
                )}
              </div>
            )}

            {tab === 'mistakes' && (
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {exercise.mistakes.map((m, i) => (
                  <div key={i} className="lw-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#f87171' }}>Fault: {m.fault}</div>
                    <div style={{ fontSize: 13, color: 'var(--lw-text-2)', marginTop: 4 }}>Fix: {m.fix}</div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'ladder' && (
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div className="lw-label">Easier Regressions</div>
                  {exercise.regressions.length === 0 ? (
                    <div className="lw-dim" style={{ fontSize: 12 }}>Foundational entry movement.</div>
                  ) : (
                    exercise.regressions.map((id) => {
                      const target = exerciseMap[id];
                      if (!target) return null;
                      return (
                        <button key={id} type="button" className="lw-card-interactive" style={{ width: '100%', padding: 12, marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={() => onNavigate(`/workout/exercise/${id}`)}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><ArrowLeft size={13} /> {target.name}</span>
                          <span className="lw-pill">{target.difficulty}</span>
                        </button>
                      );
                    })
                  )}
                </div>
                <div>
                  <div className="lw-label">Harder Progressions</div>
                  {exercise.progressions.length === 0 ? (
                    <div className="lw-dim" style={{ fontSize: 12 }}>Progress via added load, tempo, or extra clean reps.</div>
                  ) : (
                    exercise.progressions.map((id) => {
                      const target = exerciseMap[id];
                      if (!target) return null;
                      return (
                        <button key={id} type="button" className="lw-card-interactive" style={{ width: '100%', padding: 12, marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={() => onNavigate(`/workout/exercise/${id}`)}>
                          <span>{target.name}</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span className="lw-pill">{target.difficulty}</span><ArrowRight size={13} /></span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {tab === 'prescriptions' && (
              <div style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                  {prescriptionKeys.map((k) => (
                    <button key={k} type="button" className={`lw-chip ${goalTab === k ? 'is-active' : ''}`} style={{ textTransform: 'capitalize' }} onClick={() => setGoalTab(k)}>
                      {k}
                    </button>
                  ))}
                </div>
                {activeGoal ? (
                  <div className="lw-grid-2">
                    <div className="lw-stat-box"><div className="lw-stat-label">Sets</div><div className="lw-stat-value lw-mono">{activeGoal.sets}</div></div>
                    <div className="lw-stat-box"><div className="lw-stat-label">Reps / Time</div><div className="lw-stat-value lw-mono">{activeGoal.reps}</div></div>
                    <div className="lw-stat-box"><div className="lw-stat-label">Intensity</div><div className="lw-stat-value lw-mono" style={{ fontSize: 18 }}>{activeGoal.intensity}</div></div>
                    <div className="lw-stat-box"><div className="lw-stat-label">Rest</div><div className="lw-stat-value lw-mono" style={{ fontSize: 18 }}>{activeGoal.rest}</div></div>
                  </div>
                ) : (
                  <div className="lw-muted" style={{ fontSize: 13 }}>Customize targets in Trainer Edit.</div>
                )}
              </div>
            )}
          </>
        )}

        {/* Sticky Primary CTA */}
        <div style={{ marginTop: 28, display: 'flex', gap: 10 }}>
          <button type="button" className="lw-btn lw-btn-primary lw-btn-lg" style={{ flex: 1 }} onClick={handleAdd}>
            {addedToast ? <><Check size={16} /> Added to Session</> : <><Plus size={16} /> Add to Active Session</>}
          </button>
          <button type="button" className="lw-btn lw-btn-lg" onClick={() => { onAddToSession(exercise.id); onNavigate('/workout/session'); }}>
            Log Now
          </button>
        </div>
      </div>
    </div>
  );
}
