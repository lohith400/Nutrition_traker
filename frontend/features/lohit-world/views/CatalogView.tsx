import React, { useMemo, useState } from 'react';
import { ArrowRight, Dumbbell, Plus, Search, X } from 'lucide-react';
import type { DifficultyLevel, Exercise, ModalitySlug } from '../types';
import { MODALITIES } from '../data/modalities';
import { BODY_REGIONS } from '../data/anatomy';

interface CatalogViewProps {
  exercises: Exercise[];
  initialModality?: string | null;
  onNavigate: (path: string) => void;
}

export function CatalogView({ exercises, initialModality, onNavigate }: CatalogViewProps) {
  const [query, setQuery] = useState('');
  const [modality, setModality] = useState<string>(initialModality || 'all');
  const [region, setRegion] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<string>('all');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (modality !== 'all' && !ex.modalities.includes(modality as ModalitySlug)) return false;
      if (region !== 'all' && ex.region !== region) return false;
      if (difficulty !== 'all' && ex.difficulty !== (difficulty as DifficultyLevel)) return false;
      if (q) {
        const hay = `${ex.name} ${ex.subtitle || ''} ${ex.equipment.join(' ')} ${ex.subMuscles.join(' ')} ${ex.region}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exercises, query, modality, region, difficulty]);

  const hasFilters = modality !== 'all' || region !== 'all' || difficulty !== 'all' || query.trim() !== '';

  return (
    <div>
      <div className="lw-section-head">
        <div>
          <div className="lw-eyebrow">Level 4 · Master Exercise Catalog</div>
          <h1 className="lw-h1" style={{ marginTop: 4 }}>All Movements ({list.length})</h1>
        </div>
        <button type="button" className="lw-btn lw-btn-primary" onClick={() => onNavigate('/workout/studio?tab=create')}>
          <Plus size={15} /> Create Custom Exercise
        </button>
      </div>

      {/* Filters */}
      <div className="lw-card" style={{ padding: 16, marginBottom: 20 }}>
        <div className="lw-filter-grid">
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--lw-text-3)' }} />
            <input
              className="lw-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search name, muscle, equipment..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select className="lw-select" value={modality} onChange={(e) => setModality(e.target.value)} aria-label="Filter modality">
            <option value="all">All Modalities</option>
            {MODALITIES.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
          </select>
          <select className="lw-select" value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Filter body region">
            <option value="all">All Body Regions</option>
            {BODY_REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <select className="lw-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} aria-label="Filter difficulty">
            <option value="all">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
        {hasFilters && (
          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              className="lw-btn lw-btn-sm lw-btn-ghost"
              onClick={() => { setQuery(''); setModality('all'); setRegion('all'); setDifficulty('all'); }}
            >
              <X size={12} /> Clear filters
            </button>
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <div className="lw-card" style={{ textAlign: 'center', padding: 48 }}>
          <div className="lw-h3">No exercises match those filters</div>
          <p className="lw-muted" style={{ marginTop: 6 }}>Clear filters or add a custom exercise in Trainer Studio.</p>
        </div>
      ) : (
        <div className="lw-grid-3">
          {list.map((ex) => (
            <button
              key={ex.id}
              type="button"
              className="lw-card-interactive"
              onClick={() => onNavigate(`/workout/exercise/${ex.id}`)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                <span className="lw-pill" style={{ textTransform: 'capitalize' }}>{ex.region}</span>
                <span className="lw-pill lw-pill-accent">{ex.tier === 'animated_3d' ? '3D Animated' : '3D Key-Pose'}</span>
              </div>
              <div className="lw-h3" style={{ marginTop: 12 }}>{ex.name}</div>
              {ex.subtitle && <div className="lw-muted" style={{ fontSize: 12, marginTop: 2 }}>{ex.subtitle}</div>}
              <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                <span className="lw-pill lw-mono" style={{ textTransform: 'capitalize' }}>{ex.difficulty}</span>
                <span className="lw-pill lw-mono" style={{ textTransform: 'capitalize' }}>{ex.force}</span>
                {ex.isCustom && <span className="lw-pill lw-pill-emerald">Custom</span>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, fontSize: 11, color: 'var(--lw-text-3)' }}>
                <span className="lw-mono">{ex.met} MET · {ex.tempo}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--lw-text)' }}>
                  <Dumbbell size={12} /> 3D <ArrowRight size={12} />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
