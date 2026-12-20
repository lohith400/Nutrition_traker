import { useCallback, useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
}

export function useWakeLock(enabled: boolean) {
  const [active, setActive] = useState(false);
  const [supported] = useState(() => typeof navigator !== 'undefined' && 'wakeLock' in navigator);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  const acquire = useCallback(async () => {
    if (!supported) return;
    try {
      const nav = navigator as unknown as { wakeLock: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } };
      sentinelRef.current = await nav.wakeLock.request('screen');
      setActive(true);
    } catch {
      setActive(false);
    }
  }, [supported]);

  const release = useCallback(async () => {
    try {
      if (sentinelRef.current && !sentinelRef.current.released) {
        await sentinelRef.current.release();
      }
    } catch {
      // ignore
    } finally {
      sentinelRef.current = null;
      setActive(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      void release();
      return;
    }
    void acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible' && enabled) {
        void acquire();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      void release();
    };
  }, [enabled, acquire, release]);

  return { active, supported };
}
