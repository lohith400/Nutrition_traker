import { useEffect, useState } from 'react';

export type QualityTier = 'high' | 'mid' | 'low' | 'none';

/** Picks how much 3D this device can take. 'none' = show the flat version instead. */
function detect(): QualityTier {
  if (typeof window === 'undefined') return 'none';
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return 'none';
  try {
    const c = document.createElement('canvas');
    if (!(c.getContext('webgl2') || c.getContext('webgl'))) return 'none';
  } catch {
    return 'none';
  }
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 4;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  if (cores >= 8 && mem >= 8 && !small) return 'high';
  if (cores >= 4 && mem >= 4) return 'mid';
  return 'low';
}

export function useQualityTier(): QualityTier {
  const [tier, setTier] = useState<QualityTier>('none');
  useEffect(() => setTier(detect()), []);
  return tier;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}
