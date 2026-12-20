import { useState } from 'react';
import type { Exercise, ThemeMode } from '../types';
import { Stage3D } from './Stage3D';
import { Stage3DErrorBoundary } from './Stage3DErrorBoundary';
import { usePrefersReducedMotion, useQualityTier } from '../utils/useQualityTier';

interface DemoStageProps {
  exercise: Exercise;
  theme: ThemeMode;
  customAvatarUrl?: string;
}

/** Looping 3D demo of one movement. Falls back to the written steps on devices without 3D. */
export function DemoStage({ exercise, theme, customAvatarUrl }: DemoStageProps) {
  const tier = useQualityTier();
  const reduced = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0.35);

  if (tier === 'none') {
    return (
      <ol className="lw2-demo-flat">
        {exercise.steps.slice(0, 4).map((s, i) => (
          <li key={i}><strong>{s.title}</strong> {s.cue}</li>
        ))}
      </ol>
    );
  }
  return (
    <div className="lw2-demo-stage">
      <Stage3DErrorBoundary>
        <Stage3D
          exercise={exercise}
          progress={progress}
          playing={!reduced}
          speed={0.6}
          xray={false}
          theme={theme}
          cameraPreset={exercise.defaultCamera || 'threeQuarter'}
          cameraNonce={0}
          customAvatarUrl={customAvatarUrl}
          onProgressTick={setProgress}
        />
      </Stage3DErrorBoundary>
    </div>
  );
}
