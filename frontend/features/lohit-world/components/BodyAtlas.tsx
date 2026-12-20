import React, { useState } from 'react';
import type { BodyRegionId, SubMuscleId } from '../types';

interface BodyAtlasProps {
  selectedRegion?: BodyRegionId | null;
  selectedMuscle?: SubMuscleId | null;
  onSelectRegion: (region: BodyRegionId, muscle?: SubMuscleId) => void;
  compact?: boolean;
}

export function BodyAtlas({
  selectedRegion,
  selectedMuscle,
  onSelectRegion,
  compact = false,
}: BodyAtlasProps) {
  const [side, setSide] = useState<'front' | 'back'>('front');

  const cls = (region: BodyRegionId, muscles: SubMuscleId[] = []) => {
    const active =
      (selectedMuscle && muscles.includes(selectedMuscle)) ||
      (!selectedMuscle && selectedRegion === region);
    return `lw-muscle-path${active ? ' is-active' : ''}`;
  };

  return (
    <div className="lw-atlas-svg-card" style={compact ? { padding: 14 } : undefined}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span className="lw-eyebrow">{side === 'front' ? 'Anterior View' : 'Posterior View'}</span>
        <div className="lw-tabs">
          <button type="button" className={`lw-tab ${side === 'front' ? 'is-active' : ''}`} onClick={() => setSide('front')}>
            Front
          </button>
          <button type="button" className={`lw-tab ${side === 'back' ? 'is-active' : ''}`} onClick={() => setSide('back')}>
            Back
          </button>
        </div>
      </div>

      <svg
        viewBox="0 0 220 420"
        style={{ width: '100%', maxHeight: compact ? 290 : 420, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={`Interactive ${side} human muscle map`}
      >
        {/* Head (non-interactive) */}
        <ellipse cx="110" cy="36" rx="18" ry="22" fill="var(--lw-surface-3)" stroke="var(--lw-border-strong)" strokeWidth="1" />
        {/* Neck */}
        <rect
          x="100" y="56" width="20" height="16" rx="5"
          className={cls('neck', ['neck_flexors'])}
          onClick={() => onSelectRegion('neck', 'neck_flexors')}
        />

        {side === 'front' ? (
          <g>
            {/* Traps (front upper edge) */}
            <path d="M98,66 L74,78 L98,80 Z" className={cls('back', ['traps'])} onClick={() => onSelectRegion('back', 'traps')} />
            <path d="M122,66 L146,78 L122,80 Z" className={cls('back', ['traps'])} onClick={() => onSelectRegion('back', 'traps')} />
            {/* Shoulders */}
            <path d="M74,78 Q56,82 54,104 L70,112 L78,86 Z" className={cls('shoulders', ['front_delts', 'side_delts'])} onClick={() => onSelectRegion('shoulders', 'front_delts')} />
            <path d="M146,78 Q164,82 166,104 L150,112 L142,86 Z" className={cls('shoulders', ['front_delts', 'side_delts'])} onClick={() => onSelectRegion('shoulders', 'side_delts')} />
            {/* Chest */}
            <path d="M78,84 L108,84 L108,124 Q86,128 74,112 Z" className={cls('chest', ['upper_chest', 'mid_lower_chest'])} onClick={() => onSelectRegion('chest', 'mid_lower_chest')} />
            <path d="M142,84 L112,84 L112,124 Q134,128 146,112 Z" className={cls('chest', ['upper_chest', 'mid_lower_chest'])} onClick={() => onSelectRegion('chest', 'upper_chest')} />
            {/* Biceps */}
            <path d="M55,108 L70,114 L67,154 L51,150 Z" className={cls('arms', ['biceps'])} onClick={() => onSelectRegion('arms', 'biceps')} />
            <path d="M165,108 L150,114 L153,154 L169,150 Z" className={cls('arms', ['biceps'])} onClick={() => onSelectRegion('arms', 'biceps')} />
            {/* Forearms */}
            <path d="M51,154 L66,158 L58,208 L46,204 Z" className={cls('arms', ['forearms'])} onClick={() => onSelectRegion('arms', 'forearms')} />
            <path d="M169,154 L154,158 L162,208 L174,204 Z" className={cls('arms', ['forearms'])} onClick={() => onSelectRegion('arms', 'forearms')} />
            {/* Abs */}
            <rect x="94" y="128" width="14" height="19" rx="3" className={cls('core', ['abs'])} onClick={() => onSelectRegion('core', 'abs')} />
            <rect x="112" y="128" width="14" height="19" rx="3" className={cls('core', ['abs'])} onClick={() => onSelectRegion('core', 'abs')} />
            <rect x="94" y="150" width="14" height="19" rx="3" className={cls('core', ['abs'])} onClick={() => onSelectRegion('core', 'abs')} />
            <rect x="112" y="150" width="14" height="19" rx="3" className={cls('core', ['abs'])} onClick={() => onSelectRegion('core', 'abs')} />
            <rect x="96" y="172" width="12" height="22" rx="3" className={cls('core', ['abs'])} onClick={() => onSelectRegion('core', 'abs')} />
            <rect x="112" y="172" width="12" height="22" rx="3" className={cls('core', ['abs'])} onClick={() => onSelectRegion('core', 'abs')} />
            {/* Obliques */}
            <path d="M77,124 L91,130 L92,190 L79,180 Z" className={cls('core', ['obliques'])} onClick={() => onSelectRegion('core', 'obliques')} />
            <path d="M143,124 L129,130 L128,190 L141,180 Z" className={cls('core', ['obliques'])} onClick={() => onSelectRegion('core', 'obliques')} />
            {/* Pelvis base */}
            <path d="M80,196 L140,196 L124,220 L96,220 Z" fill="var(--lw-surface-3)" stroke="var(--lw-border)" />
            {/* Quads */}
            <path d="M79,200 L106,222 L102,306 L76,302 Q70,250 79,200 Z" className={cls('legs', ['quads'])} onClick={() => onSelectRegion('legs', 'quads')} />
            <path d="M141,200 L114,222 L118,306 L144,302 Q150,250 141,200 Z" className={cls('legs', ['quads'])} onClick={() => onSelectRegion('legs', 'quads')} />
            {/* Calves / Shins */}
            <path d="M77,312 L101,312 L96,392 L82,392 Q74,350 77,312 Z" className={cls('legs', ['calves'])} onClick={() => onSelectRegion('legs', 'calves')} />
            <path d="M143,312 L119,312 L124,392 L138,392 Q146,350 143,312 Z" className={cls('legs', ['calves'])} onClick={() => onSelectRegion('legs', 'calves')} />
          </g>
        ) : (
          <g>
            {/* Traps */}
            <path d="M98,66 L122,66 L142,84 L110,122 L78,84 Z" className={cls('back', ['traps'])} onClick={() => onSelectRegion('back', 'traps')} />
            {/* Rear Delts */}
            <path d="M76,80 Q56,84 54,106 L70,112 L78,88 Z" className={cls('shoulders', ['rear_delts'])} onClick={() => onSelectRegion('shoulders', 'rear_delts')} />
            <path d="M144,80 Q164,84 166,106 L150,112 L142,88 Z" className={cls('shoulders', ['rear_delts'])} onClick={() => onSelectRegion('shoulders', 'rear_delts')} />
            {/* Mid Back */}
            <path d="M84,96 L110,126 L136,96 L130,148 L90,148 Z" className={cls('back', ['mid_back'])} onClick={() => onSelectRegion('back', 'mid_back')} />
            {/* Lats */}
            <path d="M74,104 L88,108 L90,164 L78,158 Z" className={cls('back', ['lats'])} onClick={() => onSelectRegion('back', 'lats')} />
            <path d="M146,104 L132,108 L130,164 L142,158 Z" className={cls('back', ['lats'])} onClick={() => onSelectRegion('back', 'lats')} />
            {/* Lower Back */}
            <path d="M84,154 L136,154 L134,190 L86,190 Z" className={cls('back', ['lower_back'])} onClick={() => onSelectRegion('back', 'lower_back')} />
            {/* Triceps */}
            <path d="M55,110 L70,114 L67,154 L51,150 Z" className={cls('arms', ['triceps'])} onClick={() => onSelectRegion('arms', 'triceps')} />
            <path d="M165,110 L150,114 L153,154 L169,150 Z" className={cls('arms', ['triceps'])} onClick={() => onSelectRegion('arms', 'triceps')} />
            {/* Forearms */}
            <path d="M51,154 L66,158 L58,208 L46,204 Z" className={cls('arms', ['forearms'])} onClick={() => onSelectRegion('arms', 'forearms')} />
            <path d="M169,154 L154,158 L162,208 L174,204 Z" className={cls('arms', ['forearms'])} onClick={() => onSelectRegion('arms', 'forearms')} />
            {/* Glutes */}
            <path d="M80,192 L109,192 L109,232 Q80,236 77,212 Z" className={cls('legs', ['glutes'])} onClick={() => onSelectRegion('legs', 'glutes')} />
            <path d="M140,192 L111,192 L111,232 Q140,236 143,212 Z" className={cls('legs', ['glutes'])} onClick={() => onSelectRegion('legs', 'glutes')} />
            {/* Hamstrings */}
            <path d="M77,232 L106,236 L102,306 L76,304 Z" className={cls('legs', ['hamstrings'])} onClick={() => onSelectRegion('legs', 'hamstrings')} />
            <path d="M143,232 L114,236 L118,306 L144,304 Z" className={cls('legs', ['hamstrings'])} onClick={() => onSelectRegion('legs', 'hamstrings')} />
            {/* Calves */}
            <path d="M77,312 L101,312 L96,392 L82,392 Q71,346 77,312 Z" className={cls('legs', ['calves'])} onClick={() => onSelectRegion('legs', 'calves')} />
            <path d="M143,312 L119,312 L124,392 L138,392 Q149,346 143,312 Z" className={cls('legs', ['calves'])} onClick={() => onSelectRegion('legs', 'calves')} />
          </g>
        )}
      </svg>
      <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--lw-text-3)', marginTop: 8 }}>
        Click any muscle group to filter
      </div>
    </div>
  );
}
