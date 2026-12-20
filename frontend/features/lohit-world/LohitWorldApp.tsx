import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Dumbbell,
  Flame,
  Home,
  Search,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  BodyRegionId,
  Exercise,
  LohitWorldSettings,
  ModalitySlug,
  PlannedWorkout,
  SessionExerciseEntry,
  SessionTemplate,
  Student,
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
import { TodayView } from './views/TodayView';
import { PlanView } from './views/PlanView';
import { ProgressView } from './views/ProgressView';
import { StudentsView } from './views/StudentsView';
import { loadPlan, loadStudents, savePlan, saveStudents } from './utils/planner';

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
  const [plan, setPlan] = useState<PlannedWorkout[]>(() => loadPlan());
  const [students, setStudents] = useState<Student[]>(() => loadStudents());
  const [activePlannedId, setActivePlannedId] = useState<string | null>(null);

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

  const handlePlanChange = useCallback((next: PlannedWorkout[]) => { setPlan(next); savePlan(next); }, []);
  const handleStudentsChange = useCallback((next: Student[]) => { setStudents(next); saveStudents(next); }, []);

  const handleStartPlanned = useCallback((item: PlannedWorkout) => {
    setActivePlannedId(item.id);
    handleStartTemplate(item.title, item.exerciseIds);
  }, [handleStartTemplate]);

  const handleQuickStart = useCallback((t: SessionTemplate) => {
    setActivePlannedId(null);
    handleStartTemplate(t.title, t.exerciseIds);
  }, [handleStartTemplate]);

  const handleCompleteSession = useCallback((sess: WorkoutSession) => {
    if (activePlannedId) {
      setPlan((prev) => {
        const next = prev.map((p) => (p.id === activePlannedId ? { ...p, doneSessionId: sess.id, doneAt: sess.completedAt } : p));
        savePlan(next);
        return next;
      });
      setActivePlannedId(null);
    }
    setSessions((prev) => {
      const next = [...prev, sess];
      saveSessions(next);
      writeNutritionSyncSummary(buildNutritionSyncSummary(next, settings.syncMode));
      return next;
    });
    setSessionEntries([]);
    setSessionStartedAt(null);
    onNavigate('/workout/progress');
  }, [settings.syncMode, onNavigate, activePlannedId]);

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
        <TodayView
          plan={plan}
          sessions={sessions}
          students={students}
          exerciseMap={exerciseMap}
          settings={settings}
          onStartPlanned={handleStartPlanned}
          onQuickStart={handleQuickStart}
          onNavigate={onNavigate}
        />
      );
    }
    if (path === '/workout/plan') {
      return (
        <PlanView
          key={currentPath}
          plan={plan}
          students={students}
          exerciseMap={exerciseMap}
          focusDay={params.get('day')}
          addDay={params.get('add')}
          forStudent={params.get('student')}
          onChange={handlePlanChange}
          onStartPlanned={handleStartPlanned}
        />
      );
    }
    if (path === '/workout/progress') {
      return <ProgressView sessions={sessions} plan={plan} exerciseMap={exerciseMap} onDeleteSession={handleDeleteSession} />;
    }
    if (path === '/workout/students') {
      return <StudentsView students={students} plan={plan} onChange={handleStudentsChange} onNavigate={onNavigate} />;
    }
    if (path === '/workout/learn') {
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
      <TodayView
        plan={plan}
        sessions={sessions}
        students={students}
        exerciseMap={exerciseMap}
        settings={settings}
        onStartPlanned={handleStartPlanned}
        onQuickStart={handleQuickStart}
        onNavigate={onNavigate}
      />
    );
  };

  return (
    <div className="lw-root lw2" data-lw-theme="fresh">
      <div className="lw-backdrop" />

      <header className="lw-header">
        <div className="lw-header-left">
          <button type="button" className="lw-brand" onClick={() => onNavigate('/workout')}>
            <span className="lw-brand-mark">LW</span>
            <span className="lw-brand-text">Lohit World</span>
          </button>

          <nav className="lw-nav" aria-label="Lohit World navigation">
            <button type="button" className={`lw-nav-btn ${path === '/workout' ? 'is-active' : ''}`} aria-current={path === '/workout' ? 'page' : undefined} onClick={() => onNavigate('/workout')}>Today</button>
            <button type="button" className={`lw-nav-btn ${path === '/workout/plan' ? 'is-active' : ''}`} aria-current={path === '/workout/plan' ? 'page' : undefined} onClick={() => onNavigate('/workout/plan')}>Plan</button>
            <button type="button" className={`lw-nav-btn ${path === '/workout/exercises' || isStudio ? 'is-active' : ''}`} aria-current={path === '/workout/exercises' || isStudio ? 'page' : undefined} onClick={() => onNavigate('/workout/exercises')}>Library</button>
            <button type="button" className={`lw-nav-btn ${path === '/workout/learn' || path.startsWith('/workout/modality') || path.startsWith('/workout/anatomy') || path === '/workout/goals' ? 'is-active' : ''}`} aria-current={path === '/workout/learn' || path.startsWith('/workout/modality') || path.startsWith('/workout/anatomy') || path === '/workout/goals' ? 'page' : undefined} onClick={() => onNavigate('/workout/learn')}>Learn</button>
            <button type="button" className={`lw-nav-btn ${path === '/workout/progress' ? 'is-active' : ''}`} aria-current={path === '/workout/progress' ? 'page' : undefined} onClick={() => onNavigate('/workout/progress')}>Progress</button>
            <button type="button" className={`lw-nav-btn ${path === '/workout/students' ? 'is-active' : ''}`} aria-current={path === '/workout/students' ? 'page' : undefined} onClick={() => onNavigate('/workout/students')}>Students</button>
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
          <button type="button" className="lw-exit-btn" onClick={onExitToNutrition}>
            <ArrowLeft size={13} /> Nutrition
          </button>
        </div>
      </header>

      <main className={`lw-main ${isStudio ? 'is-studio' : ''}`}>{renderView()}</main>

      {/* Mobile Bottom Navigation */}
      <nav className="lw-mobile-bar" aria-label="Mobile navigation">
        <button type="button" className={`lw-mobile-tab ${path === '/workout' ? 'is-active' : ''}`} onClick={() => onNavigate('/workout')}>
          <Home size={18} /> Today
        </button>
        <button type="button" className={`lw-mobile-tab ${path === '/workout/plan' ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/plan')}>
          <CalendarDays size={18} /> Plan
        </button>
        <button type="button" className={`lw-mobile-tab ${path === '/workout/exercises' || isStudio || path === '/workout/learn' ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/exercises')}>
          <Dumbbell size={18} /> Library
        </button>
        <button type="button" className={`lw-mobile-tab ${path === '/workout/progress' ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/progress')}>
          <TrendingUp size={18} /> Progress
        </button>
        <button type="button" className={`lw-mobile-tab ${path === '/workout/students' ? 'is-active' : ''}`} onClick={() => onNavigate('/workout/students')}>
          <Users size={18} /> Students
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
