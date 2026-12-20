import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Dumbbell, Play, Shield, User } from 'lucide-react';
import type { Exercise, ModalitySlug } from '../types';
import { MODALITIES, MODALITY_MAP } from '../data/modalities';
import { BODY_REGIONS } from '../data/anatomy';
import { computeVdotPaces } from '../utils/metrics';

interface ModalityViewProps {
  slug: ModalitySlug;
  exercises: Exercise[];
  onNavigate: (path: string) => void;
  onStartTemplate: (title: string, ids: string[]) => void;
}

export function ModalityView({ slug, exercises, onNavigate, onStartTemplate }: ModalityViewProps) {
  const mod = MODALITY_MAP[slug] || MODALITIES[0];
  const filtered = exercises.filter((e) => e.modalities.includes(mod.slug));

  const [fiveKMin, setFiveKMin] = useState(25);
  const [tempC, setTempC] = useState(26);
  const vdot = mod.slug === 'running' ? computeVdotPaces(fiveKMin, tempC) : null;

  return (
    <div>
      <div className="lw-crumbs" style={{ marginBottom: 14 }}>
        <button type="button" className="lw-crumb-btn" onClick={() => onNavigate('/workout')}>Lohit World</button>
        <ChevronRight size={12} />
        <span>Modality</span>
        <ChevronRight size={12} />
        <span style={{ color: 'var(--lw-text)' }}>{mod.name}</span>
      </div>

      {/* Modality Switcher Strip */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, marginBottom: 18 }}>
        {MODALITIES.map((m) => (
          <button
            key={m.slug}
            type="button"
            className={`lw-chip ${m.slug === mod.slug ? 'is-active' : ''}`}
            onClick={() => onNavigate(`/workout/modality/${m.slug}`)}
          >
            {m.shortName}
          </button>
        ))}
      </div>

      {/* Hero */}
      <div className="lw-card" style={{ padding: 28, background: 'radial-gradient(60% 100% at 90% 10%, var(--lw-accent-glow), transparent 65%), var(--lw-surface)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <span className="lw-pill lw-pill-accent lw-mono">{mod.metRange} · {mod.loadBucket.toUpperCase()}</span>
          <span className="lw-mono lw-dim" style={{ fontSize: 11 }}>{mod.anchor}</span>
        </div>
        <h1 className="lw-h1" style={{ marginTop: 12 }}>{mod.name}</h1>
        <p className="lw-muted" style={{ maxWidth: 680, marginTop: 8, fontSize: 15 }}>{mod.tagline}</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 16 }}>
          {mod.subStyles.map((st) => (
            <span key={st} className="lw-pill">{st}</span>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
          {filtered.length > 0 && (
            <button
              type="button"
              className="lw-btn lw-btn-primary"
              onClick={() => onStartTemplate(`${mod.shortName} Session`, filtered.slice(0, 5).map((e) => e.id))}
            >
              <Play size={14} /> Launch {mod.shortName} Session
            </button>
          )}
          <button type="button" className="lw-btn" onClick={() => onNavigate('/workout/anatomy')}>
            <User size={14} /> Drill Down by Muscle
          </button>
          <button type="button" className="lw-btn lw-btn-ghost" onClick={() => onNavigate('/workout')}>
            <ArrowLeft size={14} /> Hub
          </button>
        </div>

        <div style={{ marginTop: 18, padding: '12px 14px', borderRadius: 10, background: 'rgba(7,7,9,0.5)', border: '1px solid var(--lw-border)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
          <Shield size={15} style={{ color: 'var(--lw-accent-bright)', flexShrink: 0 }} />
          <span className="lw-muted">{mod.accentNote}</span>
        </div>
      </div>

      {/* Gym / Calisthenics quick Body-Part drill-down */}
      {(mod.slug === 'gym' || mod.slug === 'calisthenics') && (
        <section className="lw-section">
          <div className="lw-section-head">
            <div>
              <div className="lw-eyebrow">Level 2 → Level 3 Drill-Down</div>
              <h2 className="lw-h2" style={{ marginTop: 4 }}>Select a body region</h2>
            </div>
          </div>
          <div className="lw-grid-4">
            {BODY_REGIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                className="lw-card-interactive"
                style={{ padding: 16 }}
                onClick={() => onNavigate(`/workout/anatomy/${r.id}`)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="lw-h3">{r.name}</span>
                  <ArrowRight size={14} className="lw-dim" />
                </div>
                <div className="lw-muted" style={{ fontSize: 12, marginTop: 4 }}>
                  {r.subMuscles.length} sub-muscles{r.bridgeSubMuscles ? ' + bridge' : ''}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Running VDOT Pace Calculator */}
      {mod.slug === 'running' && vdot && (
        <section className="lw-section lw-card">
          <div className="lw-section-head" style={{ marginBottom: 14 }}>
            <div>
              <div className="lw-eyebrow">Jack Daniels VDOT Calculator</div>
              <h2 className="lw-h2" style={{ marginTop: 4 }}>Your 5 training pace zones</h2>
            </div>
            <span className="lw-pill lw-pill-accent lw-mono">VDOT {vdot.vdot}</span>
          </div>
          <div className="lw-grid-2" style={{ maxWidth: 520, marginBottom: 18 }}>
            <div>
              <label className="lw-label" htmlFor="lw-5k">Recent 5K Time (minutes)</label>
              <input
                id="lw-5k"
                type="number"
                min={14}
                max={45}
                step={0.5}
                className="lw-input lw-mono"
                value={fiveKMin}
                onChange={(e) => setFiveKMin(Number(e.target.value) || 25)}
              />
            </div>
            <div>
              <label className="lw-label" htmlFor="lw-temp">Ambient Temp (°C) {vdot.heatPct > 0 ? `(+${vdot.heatPct}% heat adj)` : ''}</label>
              <input
                id="lw-temp"
                type="number"
                min={0}
                max={45}
                className="lw-input lw-mono"
                value={tempC}
                onChange={(e) => setTempC(Number(e.target.value) || 20)}
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            {vdot.zones.map((z) => (
              <div key={z.code} className="lw-stat-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="lw-eyebrow">Zone {z.code}</span>
                  <span className="lw-dim" style={{ fontSize: 10 }}>{z.share}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 13, marginTop: 4 }}>{z.name}</div>
                <div className="lw-mono" style={{ fontSize: 13, color: 'var(--lw-accent-bright)', marginTop: 6 }}>{z.pace}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Exercises in Modality */}
      <section className="lw-section">
        <div className="lw-section-head">
          <div>
            <div className="lw-eyebrow">Library</div>
            <h2 className="lw-h2" style={{ marginTop: 4 }}>{filtered.length} {mod.shortName} exercises</h2>
          </div>
          <button type="button" className="lw-btn lw-btn-sm lw-btn-ghost" onClick={() => onNavigate(`/workout/exercises?modality=${mod.slug}`)}>
            Open filtered catalog <ArrowRight size={13} />
          </button>
        </div>
        <div className="lw-grid-3">
          {filtered.map((ex) => (
            <button
              key={ex.id}
              type="button"
              className="lw-card-interactive"
              onClick={() => onNavigate(`/workout/exercise/${ex.id}`)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="lw-pill lw-mono" style={{ textTransform: 'capitalize' }}>{ex.difficulty}</span>
                <span className="lw-pill lw-pill-accent">{ex.tier === 'animated_3d' ? '3D Animated' : '3D Key-Pose'}</span>
              </div>
              <div className="lw-h3" style={{ marginTop: 12 }}>{ex.name}</div>
              {ex.subtitle && <div className="lw-muted" style={{ fontSize: 12, marginTop: 2 }}>{ex.subtitle}</div>}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, fontSize: 11, color: 'var(--lw-text-3)' }}>
                <span className="lw-mono">{ex.met} MET · {ex.steps.length} steps</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--lw-text)' }}>
                  <Dumbbell size={12} /> Studio
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
