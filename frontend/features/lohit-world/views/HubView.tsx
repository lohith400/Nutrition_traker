import React from 'react';
import { Activity, ArrowRight, Compass, Dumbbell, Flame, Play, SlidersHorizontal, Target, User } from 'lucide-react';
import type { Exercise, LohitWorldSettings, WorkoutSession } from '../types';
import { MODALITIES } from '../data/modalities';
import { GOAL_BLUEPRINTS } from '../data/goals';
import { computeLoadTelemetry } from '../utils/metrics';
import { BodyAtlas } from '../components/BodyAtlas';

interface HubViewProps {
  exercises: Exercise[];
  sessions: WorkoutSession[];
  settings: LohitWorldSettings;
  activeCount: number;
  onNavigate: (path: string) => void;
  onStartTemplate: (title: string, ids: string[]) => void;
}

export function HubView({
  exercises,
  sessions,
  settings,
  activeCount,
  onNavigate,
  onStartTemplate,
}: HubViewProps) {
  const tel = computeLoadTelemetry(sessions);

  const acwrBadge = (val: number | null) => {
    if (val === null) return 'Building baseline';
    if (val < 0.8) return 'Underloaded';
    if (val <= 1.3) return 'Optimal zone';
    if (val <= 1.5) return 'Caution';
    return 'High spike risk';
  };

  return (
    <div>
      {/* Editorial Hero */}
      <section className="lw-hero">
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <span className="lw-pill lw-pill-accent">
              <Flame size={12} /> Workout Mode
            </span>
            <span className="lw-mono lw-dim" style={{ fontSize: 11 }}>
              {exercises.length} verified movements · 8 pillars
            </span>
          </div>
          <h1 className="lw-h1">
            {settings.athleteName ? `${settings.athleteName}'s` : 'Lohit'} Performance Studio.
          </h1>
          <p className="lw-muted" style={{ marginTop: 12, maxWidth: 540, fontSize: 15 }}>
            Every discipline in one distraction-free space — gym, calisthenics, core, running, HIIT, Zumba, yoga, and mobility — with interactive 3D step-by-step execution and calibrated nutrition sync.
          </p>
          <div className="lw-hero-actions">
            {activeCount > 0 ? (
              <button type="button" className="lw-btn lw-btn-primary lw-btn-lg" onClick={() => onNavigate('/workout/session')}>
                <Play size={15} /> Resume Active Session ({activeCount})
              </button>
            ) : (
              <button
                type="button"
                className="lw-btn lw-btn-primary lw-btn-lg"
                onClick={() =>
                  onStartTemplate('Upper Strength Foundation', [
                    'barbell-bench-press',
                    'pull-up',
                    'overhead-barbell-press',
                    'barbell-row',
                    'dumbbell-lateral-raise',
                  ])
                }
              >
                <Play size={15} /> Start Today&apos;s Session
              </button>
            )}
            <button type="button" className="lw-btn lw-btn-lg" onClick={() => onNavigate('/workout/exercise/barbell-bench-press')}>
              <Dumbbell size={15} /> Open 3D Bench Press
            </button>
            <button type="button" className="lw-btn lw-btn-ghost lw-btn-lg" onClick={() => onNavigate('/workout/anatomy/legs?muscle=hamstrings')}>
              <User size={15} /> Body Atlas
            </button>
          </div>
        </div>

        {/* Weekly Telemetry Strip */}
        <div className="lw-hero-telemetry">
          <div className="lw-stat-box">
            <div className="lw-stat-label">7-Day sRPE Load</div>
            <div className="lw-stat-value lw-mono">{tel.weeklySrpeAu.toLocaleString()}</div>
            <div className="lw-stat-sub">AU · {tel.weeklySessions} sessions · {tel.weeklyDuration}m</div>
          </div>
          <div className="lw-stat-box">
            <div className="lw-stat-label">Effective Burn (7d)</div>
            <div className="lw-stat-value lw-mono">{tel.weeklyEffKcal.toLocaleString()}</div>
            <div className="lw-stat-sub">kcal (72% of {tel.weeklyNetKcal} net)</div>
          </div>
          <div className="lw-stat-box">
            <div className="lw-stat-label">ACWR · Strength</div>
            <div className="lw-stat-value lw-mono">{tel.acwrStrength ?? '—'}</div>
            <div className="lw-stat-sub">{acwrBadge(tel.acwrStrength)}</div>
          </div>
          <div className="lw-stat-box">
            <div className="lw-stat-label">ACWR · Cardio</div>
            <div className="lw-stat-value lw-mono">{tel.acwrCardio ?? '—'}</div>
            <div className="lw-stat-sub">{acwrBadge(tel.acwrCardio)}</div>
          </div>
        </div>
      </section>

      {/* Four Discovery Lenses */}
      <section className="lw-section">
        <div className="lw-grid-4">
          {[
            { icon: <Compass size={17} />, title: 'Modality Worlds', desc: '8 global training pillars', path: '/workout/modality/gym' },
            { icon: <User size={17} />, title: 'Body Atlas', desc: 'Region → Sub-muscle drill-down', path: '/workout/anatomy/legs' },
            { icon: <Target size={17} />, title: 'Goal Blueprints', desc: 'Fat loss, gain, recomp, hybrid', path: '/workout/goals' },
            { icon: <SlidersHorizontal size={17} />, title: 'Trainer Studio', desc: 'Edit cues, logs, sync & 3D rig', path: '/workout/studio' },
          ].map((lens) => (
            <button key={lens.title} type="button" className="lw-card-interactive" onClick={() => onNavigate(lens.path)}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ color: 'var(--lw-accent-bright)' }}>{lens.icon}</span>
                <ArrowRight size={14} className="lw-dim" />
              </div>
              <div className="lw-h3">{lens.title}</div>
              <div className="lw-muted" style={{ fontSize: 12, marginTop: 3 }}>{lens.desc}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 8 Modality Worlds */}
      <section className="lw-section">
        <div className="lw-section-head">
          <div>
            <div className="lw-eyebrow">01 · Modality Worlds</div>
            <h2 className="lw-h2" style={{ marginTop: 4 }}>Choose how you want to train</h2>
          </div>
          <button type="button" className="lw-btn lw-btn-sm lw-btn-ghost" onClick={() => onNavigate('/workout/exercises')}>
            Browse all {exercises.length} exercises <ArrowRight size={13} />
          </button>
        </div>

        <div className="lw-grid-4">
          {MODALITIES.map((mod) => {
            const count = exercises.filter((e) => e.modalities.includes(mod.slug)).length;
            return (
              <button
                key={mod.slug}
                type="button"
                className="lw-card-interactive"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 162 }}
                onClick={() => onNavigate(`/workout/modality/${mod.slug}`)}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span className="lw-mono" style={{ fontSize: 10, color: 'var(--lw-accent-bright)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                      {mod.metRange}
                    </span>
                    <span className="lw-pill lw-mono">{count}</span>
                  </div>
                  <div className="lw-h3" style={{ marginTop: 10 }}>{mod.name}</div>
                  <p className="lw-muted" style={{ fontSize: 12, margin: '6px 0 0', lineHeight: 1.45 }}>
                    {mod.tagline}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, fontSize: 11, color: 'var(--lw-text-3)' }}>
                  <span>{mod.subStyles.length} sub-styles</span>
                  <ArrowRight size={13} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Atlas + Goal Blueprints Split */}
      <section className="lw-section lw-grid-2" style={{ alignItems: 'start' }}>
        <div>
          <div className="lw-section-head">
            <div>
              <div className="lw-eyebrow">02 · Interactive Anatomy</div>
              <h2 className="lw-h2" style={{ marginTop: 4 }}>Tap any muscle group</h2>
            </div>
            <button type="button" className="lw-btn lw-btn-sm lw-btn-ghost" onClick={() => onNavigate('/workout/anatomy')}>
              Full Atlas <ArrowRight size={13} />
            </button>
          </div>
          <BodyAtlas
            compact
            onSelectRegion={(region, muscle) =>
              onNavigate(muscle ? `/workout/anatomy/${region}?muscle=${muscle}` : `/workout/anatomy/${region}`)
            }
          />
        </div>

        <div>
          <div className="lw-section-head">
            <div>
              <div className="lw-eyebrow">03 · Goal Blueprints</div>
              <h2 className="lw-h2" style={{ marginTop: 4 }}>Training paired with nutrition</h2>
            </div>
            <button type="button" className="lw-btn lw-btn-sm lw-btn-ghost" onClick={() => onNavigate('/workout/goals')}>
              All goals <ArrowRight size={13} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {GOAL_BLUEPRINTS.map((g) => (
              <button
                key={g.id}
                type="button"
                className="lw-card-interactive"
                style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                onClick={() => onNavigate(`/workout/goals?id=${g.id}`)}
              >
                <div>
                  <div className="lw-h3">{g.name}</div>
                  <div className="lw-muted" style={{ fontSize: 12, marginTop: 2 }}>{g.weeklySplit}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    <span className="lw-pill lw-mono">{g.calorieTarget}</span>
                    <span className="lw-pill lw-mono">Protein {g.proteinTarget}</span>
                  </div>
                </div>
                <Activity size={16} className="lw-dim" style={{ flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
