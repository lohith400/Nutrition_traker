import React from 'react';
import { ArrowRight, ChevronRight, Dumbbell, Sparkles } from 'lucide-react';
import type { BodyRegionId, Exercise, SubMuscleId, WorkoutSession } from '../types';
import { BODY_REGIONS, REGION_MAP, SUB_MUSCLES } from '../data/anatomy';
import { computeWeeklyMuscleSets, getMuscleSetCount } from '../utils/metrics';
import { BodyAtlas } from '../components/BodyAtlas';

interface AnatomyViewProps {
  regionId: BodyRegionId;
  selectedMuscle: SubMuscleId | null;
  exercises: Exercise[];
  sessions: WorkoutSession[];
  onNavigate: (path: string) => void;
}

export function AnatomyView({
  regionId,
  selectedMuscle,
  exercises,
  sessions,
  onNavigate,
}: AnatomyViewProps) {
  const region = REGION_MAP[regionId] || BODY_REGIONS[5]; // default legs
  const exMap: Record<string, Exercise> = {};
  exercises.forEach((e) => { exMap[e.id] = e; });
  const weeklyCounts = computeWeeklyMuscleSets(sessions, exMap);

  const visibleSubIds: SubMuscleId[] = [
    ...region.subMuscles,
    ...(region.bridgeSubMuscles || []),
  ];

  const matchingExercises = exercises.filter((ex) => {
    if (selectedMuscle) {
      return (
        ex.subMuscles.includes(selectedMuscle) ||
        ex.muscles.prime.includes(selectedMuscle) ||
        ex.muscles.synergist.includes(selectedMuscle)
      );
    }
    return ex.region === region.id || (region.bridgeSubMuscles?.some((m) => ex.subMuscles.includes(m)) ?? false);
  });

  return (
    <div>
      <div className="lw-crumbs" style={{ marginBottom: 14 }}>
        <button type="button" className="lw-crumb-btn" onClick={() => onNavigate('/workout')}>Lohit World</button>
        <ChevronRight size={12} />
        <span>Body Atlas</span>
        <ChevronRight size={12} />
        <button type="button" className="lw-crumb-btn" onClick={() => onNavigate(`/workout/anatomy/${region.id}`)}>{region.name}</button>
        {selectedMuscle && SUB_MUSCLES[selectedMuscle] && (
          <>
            <ChevronRight size={12} />
            <span style={{ color: 'var(--lw-text)' }}>{SUB_MUSCLES[selectedMuscle].name}</span>
          </>
        )}
      </div>

      {/* Region Tabs */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, marginBottom: 20 }}>
        {BODY_REGIONS.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`lw-chip ${r.id === region.id ? 'is-active' : ''}`}
            onClick={() => onNavigate(`/workout/anatomy/${r.id}`)}
          >
            {r.name}
          </button>
        ))}
      </div>

      <div className="lw-atlas-split">
        <BodyAtlas
          selectedRegion={region.id}
          selectedMuscle={selectedMuscle}
          onSelectRegion={(r, m) => onNavigate(m ? `/workout/anatomy/${r}?muscle=${m}` : `/workout/anatomy/${r}`)}
        />

        <div>
          <div className="lw-eyebrow">Level 2 → Level 3 · Sub-Muscle Drill-Down</div>
          <h1 className="lw-h1" style={{ marginTop: 4 }}>{region.name}</h1>
          <p className="lw-muted" style={{ marginTop: 6 }}>{region.tagline}</p>

          {region.bridgeNote && (
            <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: 'var(--lw-accent-soft)', border: '1px solid var(--lw-accent-border)', fontSize: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
              <Sparkles size={14} style={{ color: 'var(--lw-accent-bright)', flexShrink: 0 }} />
              <span>{region.bridgeNote}</span>
            </div>
          )}

          {/* Sub-Muscle Cards */}
          <div className="lw-grid-2" style={{ marginTop: 18 }}>
            {visibleSubIds.map((id) => {
              const sm = SUB_MUSCLES[id];
              const isBridge = region.bridgeSubMuscles?.includes(id);
              const isActive = selectedMuscle === id;
              const sets = getMuscleSetCount(weeklyCounts, id);
              const pct = Math.min(100, Math.round((sets / sm.weeklyTarget[0]) * 100));
              const count = exercises.filter((e) => e.subMuscles.includes(id) || e.muscles.prime.includes(id)).length;

              return (
                <button
                  key={id}
                  type="button"
                  className="lw-card-interactive"
                  style={{
                    padding: 16,
                    borderColor: isActive ? 'var(--lw-accent-bright)' : undefined,
                    background: isActive ? 'var(--lw-accent-soft)' : undefined,
                  }}
                  onClick={() =>
                    onNavigate(isActive ? `/workout/anatomy/${region.id}` : `/workout/anatomy/${region.id}?muscle=${id}`)
                  }
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="lw-h3">{sm.name}</span>
                    <span className="lw-pill lw-mono">{isBridge ? 'Bridge' : `${count} moves`}</span>
                  </div>
                  <div className="lw-muted" style={{ fontSize: 11, marginTop: 4 }}>{sm.anatomy}</div>
                  <div style={{ marginTop: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                      <span className="lw-dim">Weekly sets (direct + 0.5× syn)</span>
                      <span className="lw-mono">{sets} / {sm.weeklyTarget[0]}–{sm.weeklyTarget[1]}</span>
                    </div>
                    <div className="lw-bar">
                      <div className="lw-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Matching Exercises */}
          <div style={{ marginTop: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 className="lw-h2">
                {selectedMuscle ? `${SUB_MUSCLES[selectedMuscle].name} Exercises` : `All ${region.name} Exercises`} ({matchingExercises.length})
              </h2>
              {selectedMuscle && (
                <button type="button" className="lw-btn lw-btn-sm lw-btn-ghost" onClick={() => onNavigate(`/workout/anatomy/${region.id}`)}>
                  Show entire region
                </button>
              )}
            </div>

            <div className="lw-grid-2">
              {matchingExercises.map((ex) => {
                const isPrime = selectedMuscle ? ex.muscles.prime.includes(selectedMuscle) : true;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    className="lw-card-interactive"
                    style={{ padding: 16 }}
                    onClick={() => onNavigate(`/workout/exercise/${ex.id}`)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className={`lw-pill ${isPrime ? 'lw-pill-accent' : 'lw-pill-amber'}`}>
                        {isPrime ? 'Prime Mover' : 'Synergist'}
                      </span>
                      <span className="lw-mono lw-dim" style={{ fontSize: 11, textTransform: 'capitalize' }}>
                        {ex.mechanic}
                      </span>
                    </div>
                    <div className="lw-h3" style={{ marginTop: 10 }}>{ex.name}</div>
                    <div className="lw-muted" style={{ fontSize: 12, marginTop: 4 }}>
                      {ex.equipment.join(' · ')}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, fontSize: 11 }}>
                      <span className="lw-dim lw-mono">{ex.steps.length} steps · {ex.met} MET</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Dumbbell size={12} /> Open 3D <ArrowRight size={12} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
