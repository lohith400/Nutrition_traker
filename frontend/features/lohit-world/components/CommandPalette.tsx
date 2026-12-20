import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Compass, Dumbbell, Search, Target, User, X } from 'lucide-react';
import type { Exercise } from '../types';
import { MODALITIES } from '../data/modalities';
import { BODY_REGIONS, SUB_MUSCLE_LIST } from '../data/anatomy';
import { GOAL_BLUEPRINTS } from '../data/goals';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  exercises: Exercise[];
  onNavigate: (path: string) => void;
}

interface SearchItem {
  id: string;
  label: string;
  meta: string;
  group: 'Exercise' | 'Modality' | 'Muscle' | 'Goal';
  path: string;
}

export function CommandPalette({ open, onClose, exercises, onNavigate }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<SearchItem[]>(() => {
    const q = query.trim().toLowerCase();
    const all: SearchItem[] = [
      ...exercises.map((ex) => ({
        id: `ex-${ex.id}`,
        label: ex.name,
        meta: `${ex.region} · ${ex.difficulty} · ${ex.met} MET`,
        group: 'Exercise' as const,
        path: `/workout/exercise/${ex.id}`,
      })),
      ...MODALITIES.map((m) => ({
        id: `mod-${m.slug}`,
        label: m.name,
        meta: m.metRange,
        group: 'Modality' as const,
        path: `/workout/modality/${m.slug}`,
      })),
      ...BODY_REGIONS.map((r) => ({
        id: `reg-${r.id}`,
        label: r.name,
        meta: 'Body Region',
        group: 'Muscle' as const,
        path: `/workout/anatomy/${r.id}`,
      })),
      ...SUB_MUSCLE_LIST.map((sm) => ({
        id: `sm-${sm.id}`,
        label: sm.name,
        meta: sm.anatomy,
        group: 'Muscle' as const,
        path: `/workout/anatomy/${sm.region}?muscle=${sm.id}`,
      })),
      ...GOAL_BLUEPRINTS.map((g) => ({
        id: `goal-${g.id}`,
        label: g.name,
        meta: g.calorieTarget,
        group: 'Goal' as const,
        path: `/workout/goals?id=${g.id}`,
      })),
    ];
    if (!q) return all.slice(0, 12);
    return all
      .filter((it) => it.label.toLowerCase().includes(q) || it.meta.toLowerCase().includes(q) || it.group.toLowerCase().includes(q))
      .slice(0, 18);
  }, [query, exercises]);

  if (!open) return null;

  const iconFor = (group: SearchItem['group']) => {
    if (group === 'Exercise') return <Dumbbell size={14} />;
    if (group === 'Modality') return <Compass size={14} />;
    if (group === 'Muscle') return <User size={14} />;
    return <Target size={14} />;
  };

  return (
    <div className="lw-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Search Lohit World">
      <div className="lw-modal" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 16px',
            borderBottom: '1px solid var(--lw-border)',
          }}
        >
          <Search size={16} className="lw-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to bench press, hamstrings, plank, zumba, running..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: 14,
              color: 'var(--lw-text)',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && items[0]) {
                onNavigate(items[0].path);
                onClose();
              }
            }}
          />
          <button type="button" className="lw-icon-btn" onClick={onClose} aria-label="Close search">
            <X size={14} />
          </button>
        </div>
        <div className="lw-modal-body" style={{ padding: 8 }}>
          {items.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center' }} className="lw-muted">
              No matching exercises, muscles, or modalities.
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.path);
                  onClose();
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'transparent',
                  textAlign: 'left',
                  color: 'var(--lw-text)',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--lw-surface-2)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span className="lw-muted" style={{ flexShrink: 0 }}>{iconFor(item.group)}</span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: 13 }}>{item.label}</span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 11,
                        color: 'var(--lw-text-3)',
                        textTransform: 'capitalize',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.meta}
                    </span>
                  </span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span className="lw-pill">{item.group}</span>
                  <ArrowRight size={13} className="lw-dim" />
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
