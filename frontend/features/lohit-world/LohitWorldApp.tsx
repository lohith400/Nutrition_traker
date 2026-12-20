import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Compass,
  Dumbbell,
  Flame,
  Home,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  User,
} from 'lucide-react';
import type {
  BodyRegionId,
  Exercise,
  LohitWorldSettings,
  ModalitySlug,
  SessionExerciseEntry,
  SubMuscleId,
  WorkoutSession,
} from './types';
import { SEED_EXERCISES } from './data/exercises';
import {
  loadCustomExercises,
  loadOverrides,
  loadSessions,
  loadSettings,
  saveCustomExercises,
  saveOverrides,
  saveSessions,
  saveSettings,
  writeNutritionSyncSummary,
} from './utils/storage';
import { buildNutritionSyncSummary } from './utils/metrics';
import { CommandPalette } from './components/CommandPalette';
import { HubView } from './views/HubView';
import { ModalityView } from './views/ModalityView';
import { AnatomyView } from './views/AnatomyView';
import { CatalogView } from './views/CatalogView';
import { ExerciseStudioView } from './views/ExerciseStudioView';
import { GoalsView } from './views/GoalsView';
import { SessionView } from './views/SessionView';
import { TrainerStudioView } from './views/TrainerStudioView';

export interface LohitWorldAppProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onExitToNutrition: () => void;
}

function parseRoute(fullPath: string) {
  const [rawPath, rawSearch = ''] = (fullPath || '/workout').split('?');
  const path = rawPath.replace(/\/+$/, '') || '/workout';
  const params = new URLSearchParams(rawSearch);
  return { path, params };
}

export function LohitWorldApp({ currentPath, onNavigate, onExitToNutrition }: LohitWorldAppProps) {
  const [settings, setSettings] = useState<LohitWorldSettings>(() => loadSettings());
  const [overrides, setOverrides] = useState<Record<string, Partial<Exercise>>>(() => loadOverrides());
  const [customExercises, setCustomExercises] = useState<Exercise[]>(() => loadCustomExercises());
  const [sessions, setSessions] = useState<WorkoutSession[]>(() => loadSessions());
  const [searchOpen, setSearchOpen] = useState(false);

  // Active in-progress workout
  const [sessionTitle, setSessionTitle] = useState('Workout Session');
  const [sessionEntries, setSessionEntries] = useState<SessionExerciseEntry[]>([]);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null);

  const exercises = useMemo<Exercise[]>(() => {
    const mergedSeed = SEED_EXERCISES.map((ex) => (overrides[ex.id] ? { ...ex, ...overrides[ex.id] } : ex));
    const mergedCustom = customExercises.map((ex) => (overrides[ex.id] ? { ...ex, ...overrides[ex.id] } : ex));
    return [...mergedSeed, ...mergedCustom];
  }, [overrides, customExercises]);

  const exerciseMap = useMemo<Record<string, Exercise>>(() => {
    const map: Record<string, Exercise> = {};
    exercises.forEach((e) => { map[e.id] = e; });
    return map;
  }, [exercises]);

  // Global Cmd/Ctrl + K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentPath]);

  const handleUpdateSettings = useCallback((next: LohitWorldSettings) => {
    setSettings(next);
    saveSettings(next);
    writeNutritionSyncSummary(buildNutritionSyncSummary(sessions, next.syncMode));
  }, [sessions]);

  const handleSaveOverride = useCallback((id: string, patch: Partial<Exercise>) => {
    setOverrides((prev) => {
      const next = { ...prev, [id]: { ...(prev[id] || {}), ...patch } };
      saveOverrides(next);
      return next;
    });
  }, []);

  const handleAddCustomExercise = useCallback((ex: Exercise) => {
    setCustomExercises((prev) => {
      const next = [...prev, ex];
      saveCustomExercises(next);
      return next;
    });
  }, []);

  const handleAddToSession = useCallback((exerciseId: string) => {
    setSessionStartedAt((prev) => prev ?? Date.now());
    setSessionEntries((prev) => [
      ...prev,
      {
        exerciseId,
        sets: [
          { id: `${Date.now()}-1`, weightKg: 20, reps: 10, rir: 2, done: false },
          { id: `${Date.now()}-2`, weightKg: 20, reps: 10, rir: 2, done: false },
          { id: `${Date.now()}-3`, weightKg: 20, reps: 10, rir: 2, done: false },
        ],
      },
    ]);
  }, []);

  const handleStartTemplate = useCallback((title: string, ids: string[]) => {
    setSessionTitle(title);
    setSessionStartedAt(Date.now());
    setSessionEntries(
      ids
        .filter((id) => Boolean(exerciseMap[id]))
        .map((id, idx) => ({
          exerciseId: id,
          sets: [
            { id: `${Date.now()}-${idx}-1`, weightKg: 20, reps: 8, rir: 2, done: false },
            { id: `${Date.now()}-${idx}-2`, weightKg: 20, reps: 8, rir: 2, done: false },
            { id: `${Date.now()}-${idx}-3`, weightKg: 20, reps: 8, rir: 2, done: false },
          ],
        }))
    );
    onNavigate('/workout/session');
  }, [exerciseMap, onNavigate]);

  const handleCompleteSession = useCallback((sess: WorkoutSession) => {
    setSessions((prev) => {
      const next = [...prev, sess];
      saveSessions(next);
      writeNutritionSyncSummary(buildNutritionSyncSummary(next, settings.syncMode));
      return next;
    });
    setSessionEntries([]);
    setSessionStartedAt(null);
    onNavigate('/workout/studio?tab=history');
  }, [settings.syncMode, onNavigate]);

  const handleDeleteSession = useCallback((id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveSessions(next);
      writeNutritionSyncSummary(buildNutritionSyncSummary(next, settings.syncMode));
      return next;
    });
  }, [settings.syncMode]);

  const { path, params } = parseRoute(currentPath);
  const isStudio = path.startsWith('/workout/exercise/');

  const renderView = () => {
    if (path === '/workout') {
      return (
        <HubView
          exercises={exercises}
          sessions={sessions}
          settings={settings}
          activeCount={sessionEntries.length}
          onNavigate={onNavigate}
          onStartTemplate={handleStartTemplate}
        />
      );
    }
    if (path.startsWith('/workout/modality/')) {
      const slug = path.replace('/workout/modality/', '') as ModalitySlug;
      return <ModalityView slug={slug} exercises={exercises} onNavigate={onNavigate} onStartTemplate={handleStartTemplate} />;
    }
    if (path === '/workout/anatomy' || path.startsWith('/workout/anatomy/')) {
      const region = (path.replace('/workout/anatomy', '').replace(/^\//, '') || 'legs') as BodyRegionId;
      const muscle = (params.get('muscle') as SubMuscleId) || null;
      return <AnatomyView regionId={region} selectedMuscle={muscle} exercises={exercises} sessions={sessions} onNavigate={onNavigate} />;
    }
    if (path === '/workout/exercises') {
      return <CatalogView exercises={exercises} initialModality={params.get('modality')} onNavigate={onNavigate} />;
    }
    if (isStudio) {
      const id = path.replace('/workout/exercise/', '');
      const ex = exerciseMap[id] || exercises[0];
      return (
        <ExerciseStudioView
          exercise={ex}
          exerciseMap={exerciseMap}
          settings={settings}
          onNavigate={onNavigate}
          onAddToSession={handleAddToSession}
          onSaveOverride={handleSaveOverride}
        />
      );
    }
    if (path === '/workout/goals') {
      return <GoalsView initialGoalId={params.get('id')} exerciseMap={exerciseMap} onNavigate={onNavigate} onStartTemplate={handleStartTemplate} />;
    }
    if (path === '/workout/session') {
      return (
        <SessionView
          title={sessionTitle}
          entries={sessionEntries}
          startedAt={sessionStartedAt}
          exerciseMap={exerciseMap}
          settings={settings}
          onTitleChange={setSessionTitle}
          onUpdateEntries={setSessionEntries}
          onCompleteSession={handleCompleteSession}
          onDiscard={() => { setSessionEntries([]); setSessionStartedAt(null); }}
          onNavigate={onNavigate}
        />
      );
    }
    if (path === '/workout/studio') {
      return (
        <TrainerStudioView
          initialTab={params.get('tab')}
          exercises={exercises}
          sessions={sessions}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onAddCustomExercise={handleAddCustomExercise}
          onDeleteSession={handleDeleteSession}
          onNavigate={onNavigate}
        />
      );
    }
    return (
      <HubView
        exercises={exercises}
        sessions={sessions}
        settings={settings}
        activeCount={sessionEntries.length}
        onNavigate={onNavigate}
        onStartTemplate={handleStartTemplate}
      />
    );
  };

  return (
    <div className="lw-root" data-lw-theme={settings.theme}>
      <div className="lw-backdrop" />

      <header className="lw-header">
        <div className="lw-header-left">
          <button type="button" className="lw-brand" onClick={() => onNavigate('/workout')}>
            <span className="lw-brand-mark">LW</span>
            <span className="lw-brand-text">Lohit World</span>
          </button>

          <nav className="lw-nav" aria-label="Lohit World navigation">
            <button type="button" className={`lw-nav-btn ${path === '/workout' ? 'is-active' : ''}`} onClick={() => onNavigate('/workout')}>
              Hub
            </button>
            <button type="button" className={`lw-nav-btn ${path.startsWith('/workout/modality') ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/modality/gym')}>
              Modalities
            </button>
            <button type="button" className={`lw-nav-btn ${path.startsWith('/workout/anatomy') ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/anatomy/legs')}>
              Body Atlas
            </button>
            <button type="button" className={`lw-nav-btn ${path === '/workout/exercises' || isStudio ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/exercises')}>
              Library
            </button>
            <button type="button" className={`lw-nav-btn ${path === '/workout/studio' ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/studio')}>
              Studio
            </button>
          </nav>
        </div>

        <div className="lw-header-right">
          {sessionEntries.length > 0 && (
            <button type="button" className="lw-btn lw-btn-primary lw-btn-sm" onClick={() => onNavigate('/workout/session')}>
              <Flame size={13} /> Live ({sessionEntries.length})
            </button>
          )}
          <button type="button" className="lw-search-trigger" onClick={() => setSearchOpen(true)} aria-label="Search exercises">
            <Search size={14} />
            <span className="lw-hide-sm">Search</span>
            <span className="lw-kbd lw-hide-sm">Ctrl K</span>
          </button>
          <button
            type="button"
            className="lw-icon-btn"
            onClick={() => handleUpdateSettings({ ...settings, theme: settings.theme === 'crimson' ? 'noir' : 'crimson' })}
            title={`Switch to ${settings.theme === 'crimson' ? 'Noir (B&W)' : 'Crimson'} theme`}
            aria-label="Toggle theme"
          >
            {settings.theme === 'crimson' ? <Moon size={14} /> : <Sun size={14} />}
          </button>
          <button type="button" className="lw-exit-btn" onClick={onExitToNutrition}>
            <ArrowLeft size={13} /> Nutrition
          </button>
        </div>
      </header>

      <main className={`lw-main ${isStudio ? 'is-studio' : ''}`}>{renderView()}</main>

      {/* Mobile Bottom Navigation */}
      <nav className="lw-mobile-bar" aria-label="Mobile navigation">
        <button type="button" className={`lw-mobile-tab ${path === '/workout' ? 'is-active' : ''}`} onClick={() => onNavigate('/workout')}>
          <Home size={18} /> Hub
        </button>
        <button type="button" className={`lw-mobile-tab ${path.startsWith('/workout/modality') ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/modality/gym')}>
          <Compass size={18} /> Modes
        </button>
        <button type="button" className={`lw-mobile-tab ${path.startsWith('/workout/anatomy') ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/anatomy/legs')}>
          <User size={18} /> Atlas
        </button>
        <button type="button" className={`lw-mobile-tab ${path === '/workout/exercises' || isStudio ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/exercises')}>
          <Dumbbell size={18} /> Moves
        </button>
        <button type="button" className={`lw-mobile-tab ${path === '/workout/session' || path === '/workout/studio' ? 'is-active' : ''}`} onClick={() => onNavigate(sessionEntries.length > 0 ? '/workout/session' : '/workout/studio')}>
          {sessionEntries.length > 0 ? <Activity size={18} /> : <SlidersHorizontal size={18} />}
          {sessionEntries.length > 0 ? 'Live' : 'Studio'}
        </button>
      </nav>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        exercises={exercises}
        onNavigate={onNavigate}
      />
    </div>
  );
}
