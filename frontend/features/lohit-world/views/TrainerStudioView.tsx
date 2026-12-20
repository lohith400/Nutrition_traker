import React, { useState } from 'react';
import { Check, Download, Plus, SlidersHorizontal, Trash2, TrendingUp } from 'lucide-react';
import type { BodyRegionId, DifficultyLevel, Exercise, LohitWorldSettings, ModalitySlug, SubMuscleId, SyncMode, WorkoutSession } from '../types';
import { BODY_REGIONS, SUB_MUSCLES } from '../data/anatomy';
import { MODALITIES } from '../data/modalities';
import { computeLoadTelemetry } from '../utils/metrics';

interface TrainerStudioViewProps {
  initialTab?: string | null;
  exercises: Exercise[];
  sessions: WorkoutSession[];
  settings: LohitWorldSettings;
  onUpdateSettings: (next: LohitWorldSettings) => void;
  onAddCustomExercise: (ex: Exercise) => void;
  onDeleteSession: (id: string) => void;
  onNavigate: (path: string) => void;
}

export function TrainerStudioView({
  initialTab,
  exercises,
  sessions,
  settings,
  onUpdateSettings,
  onAddCustomExercise,
  onDeleteSession,
  onNavigate,
}: TrainerStudioViewProps) {
  const [tab, setTab] = useState<'analytics' | 'history' | 'create' | 'settings'>(
    initialTab === 'create' || initialTab === 'history' || initialTab === 'settings' ? initialTab : 'analytics'
  );
  const tel = computeLoadTelemetry(sessions);

  // Create form state
  const [name, setName] = useState('');
  const [modality, setModality] = useState<ModalitySlug>('gym');
  const [region, setRegion] = useState<BodyRegionId>('chest');
  const [muscle, setMuscle] = useState<SubMuscleId>('mid_lower_chest');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [equipment, setEquipment] = useState('dumbbells');
  const [met, setMet] = useState(4.5);
  const [purpose, setPurpose] = useState('');
  const [createdMsg, setCreatedMsg] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    const newEx: Exercise = {
      id,
      name: name.trim(),
      modalities: [modality],
      region,
      subMuscles: [muscle],
      muscles: { prime: [muscle], synergist: [], stabilizer: ['abs'] },
      difficulty,
      force: 'push',
      mechanic: 'compound',
      equipment: equipment.split(',').map((s) => s.trim()).filter(Boolean),
      met: Number(met) || 4.0,
      loadBucket: modality === 'running' || modality === 'hiit' || modality === 'zumba' ? 'cardio' : 'strength',
      purpose: purpose.trim() || 'Custom trainer-authored movement.',
      setup: ['Set balanced stance and brace core before initiating.'],
      steps: [
        { phase: '01', title: 'Setup & Brace', cue: 'Align joints and take a steady breath.', t: 0.1 },
        { phase: '02', title: 'Controlled Execution', cue: 'Move through pain-free full range of motion.', t: 0.5 },
        { phase: '03', title: 'Return', cue: 'Reset cleanly before the next repetition.', t: 0.9 },
      ],
      breathing: 'Inhale on lowering; exhale on exertion.',
      tempo: '2-1-1-0',
      mistakes: [{ fault: 'Rushing the eccentric phase', fix: 'Use a steady 2–3 second lowering count.' }],
      regressions: [],
      progressions: [],
      prescriptions: { hypertrophy: { sets: '3', reps: '8–12', intensity: '1–2 RIR', rest: '90s' } },
      animType: 'idle',
      propType: 'none',
      tier: 'keypose_3d',
      isCustom: true,
    };
    onAddCustomExercise(newEx);
    setCreatedMsg(`Created "${newEx.name}"`);
    setName('');
    setPurpose('');
    setTimeout(() => onNavigate(`/workout/exercise/${id}`), 500);
  };

  const handleExport = () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), settings, sessions, customExercises: exercises.filter((e) => e.isCustom) }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lohit-world-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxDaily = Math.max(200, ...tel.daily7);

  return (
    <div>
      <div className="lw-section-head">
        <div>
          <div className="lw-eyebrow">Trainer Studio</div>
          <h1 className="lw-h1" style={{ marginTop: 4 }}>Command Center</h1>
        </div>
        <button type="button" className="lw-btn lw-btn-sm" onClick={handleExport}>
          <Download size={13} /> Export JSON Backup
        </button>
      </div>

      <div className="lw-tabs" style={{ marginBottom: 22 }}>
        <button type="button" className={`lw-tab ${tab === 'analytics' ? 'is-active' : ''}`} onClick={() => setTab('analytics')}>
          Load Analytics
        </button>
        <button type="button" className={`lw-tab ${tab === 'history' ? 'is-active' : ''}`} onClick={() => setTab('history')}>
          History ({sessions.length})
        </button>
        <button type="button" className={`lw-tab ${tab === 'create' ? 'is-active' : ''}`} onClick={() => setTab('create')}>
          + New Exercise
        </button>
        <button type="button" className={`lw-tab ${tab === 'settings' ? 'is-active' : ''}`} onClick={() => setTab('settings')}>
          Sync &amp; 3D Rig
        </button>
      </div>

      {tab === 'analytics' && (
        <div>
          <div className="lw-grid-4">
            <div className="lw-stat-box"><div className="lw-stat-label">7-Day sRPE</div><div className="lw-stat-value lw-mono">{tel.weeklySrpeAu}</div><div className="lw-stat-sub">Arbitrary Units</div></div>
            <div className="lw-stat-box"><div className="lw-stat-label">Monotony</div><div className="lw-stat-value lw-mono">{tel.monotony ?? '—'}</div><div className="lw-stat-sub">Target &lt; 2.0</div></div>
            <div className="lw-stat-box"><div className="lw-stat-label">Training Strain</div><div className="lw-stat-value lw-mono">{tel.strain ?? '—'}</div><div className="lw-stat-sub">Load × Monotony</div></div>
            <div className="lw-stat-box"><div className="lw-stat-label">Split ACWR</div><div className="lw-stat-value lw-mono">{tel.acwrStrength ?? '—'} / {tel.acwrCardio ?? '—'}</div><div className="lw-stat-sub">Strength / Cardio</div></div>
          </div>

          <div className="lw-card" style={{ marginTop: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <TrendingUp size={16} style={{ color: 'var(--lw-accent-bright)' }} />
              <span className="lw-h3">Last 7 Days sRPE Load (AU)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 10, alignItems: 'end', height: 150 }}>
              {tel.daily7.map((val, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                  <span className="lw-mono lw-dim" style={{ fontSize: 10 }}>{val > 0 ? val : ''}</span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 44,
                      height: `${Math.max(4, Math.round((val / maxDaily) * 110))}px`,
                      borderRadius: '6px 6px 2px 2px',
                      background: val > 0 ? 'var(--lw-accent-bright)' : 'var(--lw-surface-3)',
                    }}
                  />
                  <span className="lw-mono lw-dim" style={{ fontSize: 10 }}>{i === 6 ? 'Today' : `D-${6 - i}`}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sessions.length === 0 ? (
            <div className="lw-card lw-muted" style={{ textAlign: 'center', padding: 40 }}>
              No completed sessions yet. Finish a workout to populate history and sync telemetry.
            </div>
          ) : (
            [...sessions].reverse().map((s) => (
              <div key={s.id} className="lw-card" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div className="lw-h3">{s.title}</div>
                  <div className="lw-mono lw-dim" style={{ fontSize: 11, marginTop: 2 }}>
                    {s.date} · {s.durationMin} min · RPE {s.sessionRpe} · {s.srpeLoadAu} AU · {s.loadBucket}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="lw-pill lw-mono">Eff {s.effectiveKcal} kcal (Net {s.netKcal})</span>
                  <button type="button" className="lw-icon-btn" onClick={() => onDeleteSession(s.id)} aria-label="Delete session">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'create' && (
        <form onSubmit={handleCreate} className="lw-card" style={{ maxWidth: 640 }}>
          <div className="lw-eyebrow" style={{ marginBottom: 14 }}>Author Custom Exercise</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="lw-label">Exercise Name</label>
              <input className="lw-input" required placeholder="e.g., Weighted Ring Dip" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="lw-grid-2">
              <div>
                <label className="lw-label">Modality</label>
                <select className="lw-select" value={modality} onChange={(e) => setModality(e.target.value as ModalitySlug)}>
                  {MODALITIES.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label className="lw-label">Difficulty</label>
                <select className="lw-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
            <div className="lw-grid-2">
              <div>
                <label className="lw-label">Body Region</label>
                <select className="lw-select" value={region} onChange={(e) => setRegion(e.target.value as BodyRegionId)}>
                  {BODY_REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div>
                <label className="lw-label">Primary Muscle</label>
                <select className="lw-select" value={muscle} onChange={(e) => setMuscle(e.target.value as SubMuscleId)}>
                  {Object.values(SUB_MUSCLES).map((sm) => <option key={sm.id} value={sm.id}>{sm.name}</option>)}
                </select>
              </div>
            </div>
            <div className="lw-grid-2">
              <div>
                <label className="lw-label">Equipment (comma separated)</label>
                <input className="lw-input" value={equipment} onChange={(e) => setEquipment(e.target.value)} />
              </div>
              <div>
                <label className="lw-label">Compendium MET</label>
                <input className="lw-input lw-mono" type="number" step={0.1} value={met} onChange={(e) => setMet(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <label className="lw-label">Why Do This (Purpose)</label>
              <textarea className="lw-textarea" placeholder="Plain-English functional benefit..." value={purpose} onChange={(e) => setPurpose(e.target.value)} />
            </div>
            <button type="submit" className="lw-btn lw-btn-primary">
              <Plus size={14} /> Create &amp; Open in Studio
            </button>
            {createdMsg && <div className="lw-pill lw-pill-emerald"><Check size={12} /> {createdMsg}</div>}
          </div>
        </form>
      )}

      {tab === 'settings' && (
        <div className="lw-card" style={{ maxWidth: 640 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <SlidersHorizontal size={16} style={{ color: 'var(--lw-accent-bright)' }} />
            <span className="lw-h3">Athlete Profile, Nutrition Sync &amp; 3D Avatar</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="lw-grid-2">
              <div>
                <label className="lw-label">Display Name</label>
                <input className="lw-input" value={settings.athleteName} onChange={(e) => onUpdateSettings({ ...settings, athleteName: e.target.value })} />
              </div>
              <div>
                <label className="lw-label">Body Weight (kg) — for MET math</label>
                <input className="lw-input lw-mono" type="number" min={35} max={180} value={settings.weightKg} onChange={(e) => onUpdateSettings({ ...settings, weightKg: Number(e.target.value) || 70 })} />
              </div>
            </div>
            <div>
              <label className="lw-label">Nutrition Sync Mode</label>
              <select className="lw-select" value={settings.syncMode} onChange={(e) => onUpdateSettings({ ...settings, syncMode: e.target.value as SyncMode })}>
                <option value="adaptive_fixed">Adaptive Fixed TDEE (Recommended — no double counting)</option>
                <option value="sedentary_plus_net">Sedentary + 72% Net Burn (workout days only)</option>
                <option value="carb_periodized">Training-Day Carb Periodization</option>
              </select>
            </div>
            <div>
              <label className="lw-label">Custom 3D Avatar GLB URL (Optional)</label>
              <input
                className="lw-input lw-mono"
                placeholder="/models/lohit-avatar.glb (leave blank for built-in 3D trainer)"
                value={settings.customAvatarUrl}
                onChange={(e) => onUpdateSettings({ ...settings, customAvatarUrl: e.target.value })}
              />
              <div className="lw-dim" style={{ fontSize: 11, marginTop: 4 }}>
                Drop your Mixamo-rigged, Meshopt-compressed GLB into <code>public/models/</code> and enter its path here. Falls back automatically to the procedural trainer if missing.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
