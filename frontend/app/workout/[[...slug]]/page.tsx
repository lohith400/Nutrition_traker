'use client';

import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback } from 'react';

const LohitWorldApp = dynamic(
  () => import('../../../features/lohit-world/entry').then((m) => m.LohitWorldApp),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          minHeight: '100vh',
          background: '#070709',
          color: '#f4f4f6',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif',
          letterSpacing: '0.2em',
          fontSize: '12px',
          textTransform: 'uppercase',
        }}
      >
        Entering Lohit World
      </div>
    ),
  }
);

function WorkoutInner() {
  const pathname = usePathname() || '/workout';
  const searchParams = useSearchParams();
  const router = useRouter();
  const qs = searchParams?.toString();
  const fullPath = qs ? `${pathname}?${qs}` : pathname;

  const handleNavigate = useCallback((path: string) => router.push(path), [router]);
  const handleExit = useCallback(() => router.push('/'), [router]);

  return (
    <LohitWorldApp
      currentPath={fullPath}
      onNavigate={handleNavigate}
      onExitToNutrition={handleExit}
    />
  );
}

export default function WorkoutCatchAllPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#070709' }} />}>
      <WorkoutInner />
    </Suspense>
  );
}
