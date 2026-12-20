import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Play, Target } from 'lucide-react';
import type { Exercise } from '../types';
import { GOAL_BLUEPRINTS } from '../data/goals';

interface GoalsViewProps {
  initialGoalId?: string | null;
  exerciseMap: Record<string, Exercise>;
  onNavigate: (path: string) => void;
  onStartTemplate: (title: string, ids: string[]) => void;
}

export function GoalsView({ initialGoalId, exerciseMap, onNavigate, onStartTemplate }: GoalsViewProps) {
  const [selectedId, setSelectedId] = useState(initialGoalId || GOAL_BLUEPRINTS[0].id);
  const goal = GOAL_BLUEPRINTS.find((g) => g.id === selectedId) || GOAL_BLUEPRINTS[0];

  return (
    <div>
      <div className="lw-eyebrow">Goal Blueprints</div>
      <h1 className="lw-h1" style={{ marginTop: 4 }}>Training paired with nutrition</h1>
      <p className="lw-muted" style={{ marginTop: 6, maxWidth: 640 }}>
        Every blueprint aligns your weekly split, protein range, and calorie sync mode so workouts and diet work together without double-counting burn.
      </p>

      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, margin: '20px 0' }}>
        {GOAL_BLUEPRINTS.map((g) => (
          <button key={g.id} type="button" className={`lw-chip ${g.id === goal.id ? 'is-active' : ''}`} onClick={() => setSelectedId(g.id)}>
            {g.name}
          </button>
        ))}
      </div>

      <div className="lw-card" style={{ padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <span className="lw-pill lw-pill-accent"><Target size={12} /> {goal.syncMode.replace(/_/g, ' ')}</span>
          <button
            type="button"
            className="lw-btn lw-btn-primary"
            onClick={() => onStartTemplate(`${goal.name} Starter`, goal.sampleExerciseIds)}
          >
            <Play size={14} /> Start Template Session
          </button>
        </div>

        <h2 className="lw-h2" style={{ marginTop: 14, fontSize: 28 }}>{goal.name}</h2>
        <p className="lw-muted" style={{ marginTop: 6 }}>{goal.subtitle}</p>

        <div className="lw-grid-3" style={{ marginTop: 20 }}>
          <div className="lw-stat-box">
            <div className="lw-stat-label">Calorie Target</div>
            <div className="lw-stat-value lw-mono" style={{ fontSize: 16 }}>{goal.calorieTarget}</div>
          </div>
          <div className="lw-stat-box">
            <div className="lw-stat-label">Protein Anchor</div>
            <div className="lw-stat-value lw-mono" style={{ fontSize: 16 }}>{goal.proteinTarget}</div>
          </div>
          <div className="lw-stat-box">
            <div className="lw-stat-label">Weekly Split</div>
            <div className="lw-stat-value" style={{ fontSize: 15 }}>{goal.weeklySplit}</div>
          </div>
        </div>

        <hr className="lw-divider" />

        <div className="lw-grid-2">
          <div>
            <div className="lw-eyebrow" style={{ marginBottom: 10 }}>Core Rules</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {goal.focusNotes.map((n, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13 }}>
                  <CheckCircle2 size={15} style={{ color: 'var(--lw-accent-bright)', flexShrink: 0, marginTop: 2 }} />
                  <span className="lw-muted">{n}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="lw-eyebrow" style={{ marginBottom: 10 }}>Sample Movements</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {goal.sampleExerciseIds.map((id) => {
                const ex = exerciseMap[id];
                if (!ex) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    className="lw-card-interactive"
                    style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    onClick={() => onNavigate(`/workout/exercise/${id}`)}
                  >
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{ex.name}</span>
                    <ArrowRight size={13} className="lw-dim" />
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
