import { useCallback, useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { AnclaState, AppTab, FocusSession, ImpulseLog, UserSettings } from './types/ancla';
import { createInitialState, loadState, saveState } from './data/storage';
import {
  BADGES,
  evaluateBadges,
  getDailyQuests,
  getLevelInfo,
  toLocalDateKey,
} from './data/gamification';
import { Navigation } from './components/Navigation';
import { Onboarding } from './components/Onboarding';
import { Dashboard } from './components/Dashboard';
import { PauseFlow } from './components/PauseFlow';
import { FocusTimer } from './components/FocusTimer';
import { ProgressView } from './components/ProgressView';
import { SetupGuide } from './components/SetupGuide';

interface ToastItem {
  id: string;
  message: string;
}

function readPauseParamFromUrl(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const searchParams = new URLSearchParams(window.location.search);
  const queryApp = searchParams.get('pausa');
  if (queryApp && queryApp.trim()) return queryApp.trim();

  if (window.location.hash.includes('pausa=')) {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const hashApp = hashParams.get('pausa');
    if (hashApp && hashApp.trim()) return hashApp.trim();
  }
  return undefined;
}

export function App() {
  const [state, setState] = useState<AnclaState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('hoy');
  const [pauseModal, setPauseModal] = useState<{ open: boolean; appName?: string }>(() => {
    const fromUrl = readPauseParamFromUrl();
    return fromUrl ? { open: true, appName: fromUrl } : { open: false };
  });
  const [focusPresetMin, setFocusPresetMin] = useState<number | null>(null);
  const [focusActive, setFocusActive] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const notify = useCallback((message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const applyProgressAwards = useCallback(
    (draft: AnclaState, baseXpGain: number, labelPrefix?: string): AnclaState => {
      const todayKey = toLocalDateKey();
      const prevLevel = getLevelInfo(draft.xp).level;
      let nextXp = draft.xp + baseXpGain;

      const updated: AnclaState = {
        ...draft,
        xp: nextXp,
      };

      // Claim newly completed daily quests automatically
      const quests = getDailyQuests(updated, todayKey);
      const claimedToday = new Set(updated.completedQuestIdsByDate[todayKey] ?? []);
      const newClaimedIds: string[] = [];
      for (const q of quests) {
        if (q.completed && !claimedToday.has(q.id)) {
          claimedToday.add(q.id);
          newClaimedIds.push(q.id);
          nextXp += q.xpReward;
          notify(`Misión completada: ${q.title} (+${q.xpReward} XP)`);
        }
      }

      const withQuests: AnclaState = {
        ...updated,
        xp: nextXp,
        completedQuestIdsByDate:
          newClaimedIds.length > 0
            ? { ...updated.completedQuestIdsByDate, [todayKey]: Array.from(claimedToday) }
            : updated.completedQuestIdsByDate,
      };

      const newBadges = evaluateBadges(withQuests);
      if (newBadges.length > 0) {
        newBadges.forEach((id) => {
          const def = BADGES.find((b) => b.id === id);
          if (def) notify(`Insignia desbloqueada: ${def.icon} ${def.title}`);
        });
      }

      const finalState: AnclaState = {
        ...withQuests,
        unlockedBadges: [...withQuests.unlockedBadges, ...newBadges],
      };

      const nextLevel = getLevelInfo(finalState.xp);
      if (nextLevel.level > prevLevel) {
        notify(`¡Subiste al Nivel ${nextLevel.level}: ${nextLevel.title}!`);
      } else if (labelPrefix && baseXpGain > 0) {
        notify(`${labelPrefix} (+${baseXpGain} XP)`);
      }

      return finalState;
    },
    [notify],
  );

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    if (tab === 'configurar' && !state.settings.visitedSetup) {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, visitedSetup: true },
      }));
    }
  };

  const handleRecordImpulse = useCallback(
    (entry: Omit<ImpulseLog, 'id' | 'timestamp'>) => {
      const log: ImpulseLog = {
        ...entry,
        id: `imp-${Date.now()}`,
        timestamp: new Date().toISOString(),
      };
      const xpGain = entry.outcome === 'resisted' ? 35 : 5;
      setState((prev) =>
        applyProgressAwards(
          { ...prev, impulses: [...prev.impulses, log] },
          xpGain,
          entry.outcome === 'resisted' ? 'Impulso vencido' : undefined,
        ),
      );
    },
    [applyProgressAwards],
  );

  const handleCompleteFocus = useCallback(
    (sessionData: Omit<FocusSession, 'id' | 'xpEarned'>) => {
      const baseXp = sessionData.durationMin * 2 + (sessionData.strictMode ? 25 : 0);
      const bonus = sessionData.distractionsCount === 0 ? Math.round(baseXp * 0.25) : 0;
      const totalXp = baseXp + bonus;

      const session: FocusSession = {
        ...sessionData,
        id: `foc-${Date.now()}`,
        xpEarned: totalXp,
      };

      setState((prev) =>
        applyProgressAwards(
          { ...prev, sessions: [...prev.sessions, session] },
          totalXp,
          'Sesión completada',
        ),
      );
    },
    [applyProgressAwards],
  );

  const handleLogScreenTime = useCallback(
    (minutes: number) => {
      const todayKey = toLocalDateKey();
      setState((prev) => {
        const alreadyLogged = prev.checkins.some((c) => c.date === todayKey);
        const filtered = prev.checkins.filter((c) => c.date !== todayKey);
        const nextCheckins = [...filtered, { date: todayKey, screenTimeMin: minutes }];
        return applyProgressAwards(
          { ...prev, checkins: nextCheckins },
          alreadyLogged ? 0 : 40,
          alreadyLogged ? 'Registro actualizado' : 'Tiempo de pantalla guardado',
        );
      });
    },
    [applyProgressAwards],
  );

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleClosePause = () => {
    setPauseModal({ open: false });
    if (typeof window !== 'undefined' && window.location.search.includes('pausa=')) {
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  };

  return (
    <div className="app-shell">
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <Sparkles size={15} color="var(--accent-amber)" />
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      <Navigation activeTab={activeTab} onSelect={handleSelectTab} focusActive={focusActive} />

      <main className="main-content">
        {activeTab === 'hoy' && (
          <Dashboard
            state={state}
            onOpenPause={(app) => setPauseModal({ open: true, appName: app })}
            onGoTab={handleSelectTab}
            onLogScreenTime={handleLogScreenTime}
          />
        )}

        {activeTab === 'enfoque' && (
          <FocusTimer
            presetMinutes={focusPresetMin}
            onClearPreset={() => setFocusPresetMin(null)}
            onSessionStateChange={setFocusActive}
            onCompleteSession={handleCompleteFocus}
          />
        )}

        {activeTab === 'progreso' && <ProgressView state={state} />}

        {activeTab === 'configurar' && (
          <SetupGuide
            state={state}
            onUpdateSettings={handleUpdateSettings}
            onTestPause={(app) => setPauseModal({ open: true, appName: app })}
            onImportState={(next) => setState(next)}
            onResetAll={() => {
              const fresh = createInitialState();
              setState(fresh);
              notify('Datos reiniciados.');
            }}
            onNotify={notify}
          />
        )}
      </main>

      {!state.settings.onboarded && !pauseModal.open && (
        <Onboarding
          initialSettings={state.settings}
          onFinish={(settings) => {
            setState((prev) => ({ ...prev, settings }));
            notify('¡Bienvenido a Ancla!');
          }}
        />
      )}

      {pauseModal.open && (
        <PauseFlow
          initialAppName={pauseModal.appName}
          trapApps={state.settings.trapApps}
          pauseSeconds={state.settings.pauseSeconds}
          impulses={state.impulses}
          onRecordImpulse={handleRecordImpulse}
          onStartQuickFocus={(mins) => {
            handleClosePause();
            setFocusPresetMin(mins);
            setActiveTab('enfoque');
          }}
          onClose={handleClosePause}
        />
      )}
    </div>
  );
}

export default App;
