import { useState } from 'react';
import {
  Anchor,
  ArrowRight,
  CheckCircle2,
  Flame,
  Shield,
  Smartphone,
  Sparkles,
  Timer,
} from 'lucide-react';
import type { AnclaState, AppTab } from '../types/ancla';
import {
  computeStreak,
  formatMinutes,
  getDailyQuests,
  getLevelInfo,
  reclaimedMinutes,
  toLocalDateKey,
} from '../data/gamification';

interface DashboardProps {
  state: AnclaState;
  onOpenPause: (appName?: string) => void;
  onGoTab: (tab: AppTab) => void;
  onLogScreenTime: (minutes: number) => void;
}

export function Dashboard({ state, onOpenPause, onGoTab, onLogScreenTime }: DashboardProps) {
  const todayKey = toLocalDateKey();
  const levelInfo = getLevelInfo(state.xp);
  const streak = computeStreak(state, todayKey);
  const quests = getDailyQuests(state, todayKey);
  const savedTotalMin = reclaimedMinutes(state);

  const todayCheckin = state.checkins.find((c) => c.date === todayKey);
  const initialInputMin = todayCheckin ? todayCheckin.screenTimeMin : state.settings.goalDailyMin;
  const [hoursInput, setHoursInput] = useState(Math.floor(initialInputMin / 60));
  const [minsInput, setMinsInput] = useState(initialInputMin % 60);

  const todayResisted = state.impulses.filter(
    (i) => i.outcome === 'resisted' && toLocalDateKey(i.timestamp) === todayKey,
  ).length;

  const currentScreenMin = todayCheckin ? todayCheckin.screenTimeMin : null;
  const barReference = Math.max(state.settings.baselineDailyMin, currentScreenMin ?? 0, 60);
  const screenPct =
    currentScreenMin !== null ? Math.min(100, Math.round((currentScreenMin / barReference) * 100)) : 0;
  const goalPct = Math.min(100, Math.round((state.settings.goalDailyMin / barReference) * 100));

  const handleSaveScreenTime = () => {
    const total = Math.max(0, Math.min(1440, hoursInput * 60 + minsInput));
    onLogScreenTime(total);
  };

  return (
    <div className="stack">
      {/* Header status card */}
      <div className="card stack">
        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <div>
            <div className="tiny" style={{ textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Nivel {levelInfo.level} · {levelInfo.title}
            </div>
            <h1 style={{ fontSize: 23, marginTop: 2 }}>Hola, mantén el timón</h1>
          </div>

          <div className="row" style={{ flexWrap: 'wrap' }}>
            <span className="pill pill-amber">
              <Flame size={14} /> {streak.current} {streak.current === 1 ? 'día' : 'días'}
            </span>
            {streak.shieldActive && (
              <span className="pill pill-teal" title="Escudo de racha activo">
                <Shield size={14} /> Escudo
              </span>
            )}
          </div>
        </div>

        <div className="stack-sm">
          <div className="row-between tiny">
            <span>{state.xp} XP totales</span>
            <span>
              {levelInfo.nextXp !== null
                ? `Faltan ${levelInfo.xpToNext} XP para Nivel ${levelInfo.level + 1}`
                : 'Nivel máximo alcanzado'}
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${levelInfo.progressPct}%` }} />
          </div>
        </div>

        <div className="grid-2">
          <div className="card-elevated">
            <div className="tiny">Tiempo recuperado</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-teal)', marginTop: 2 }}>
              {formatMinutes(savedTotalMin)}
            </div>
          </div>
          <div className="card-elevated">
            <div className="tiny">Impulsos vencidos hoy</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-amber)', marginTop: 2 }}>
              {todayResisted}
            </div>
          </div>
        </div>
      </div>

      {/* Setup nudge if not visited yet */}
      {!state.settings.visitedSetup && (
        <button
          type="button"
          className="card"
          style={{
            textAlign: 'left',
            borderColor: 'var(--border-strong)',
            background: 'linear-gradient(135deg, rgba(45,212,191,0.12), rgba(19,30,38,0.95))',
          }}
          onClick={() => onGoTab('configurar')}
        >
          <div className="row-between">
            <div className="stack-sm" style={{ gap: 4 }}>
              <span className="pill pill-teal" style={{ alignSelf: 'flex-start' }}>
                <Smartphone size={13} /> Paso clave para iPhone y PC
              </span>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                Configura el freno automático para Reels y X en iPhone y Chrome
              </div>
              <p className="muted">
                Incluye el bloqueador de X en Chrome, bloqueo real de x.com en Safari y el truco de
                Reels en blanco y negro automático.
              </p>
            </div>
            <ArrowRight size={20} color="var(--accent-teal)" style={{ flexShrink: 0 }} />
          </div>
        </button>
      )}

      {/* Quick actions */}
      <div className="grid-2 grid-2-responsive">
        <button
          type="button"
          className="btn btn-primary"
          style={{ padding: '16px 18px', justifyContent: 'space-between' }}
          onClick={() => onOpenPause()}
        >
          <span className="row">
            <Anchor size={18} />
            <span>SOS Pausa (tengo ganas de scrollear)</span>
          </span>
          <ArrowRight size={16} />
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          style={{ padding: '16px 18px', justifyContent: 'space-between' }}
          onClick={() => onGoTab('enfoque')}
        >
          <span className="row">
            <Timer size={18} color="var(--accent-teal)" />
            <span>Iniciar sesión de enfoque</span>
          </span>
          <ArrowRight size={16} />
        </button>
      </div>

      {/* Screen time daily check-in */}
      <div className="card stack">
        <div className="row-between">
          <div>
            <h2 style={{ fontSize: 17 }}>Tu Tiempo de Pantalla hoy</h2>
            <p className="tiny">
              Base anterior: {formatMinutes(state.settings.baselineDailyMin)} · Meta diaria:{' '}
              {formatMinutes(state.settings.goalDailyMin)}
            </p>
          </div>
          {todayCheckin && (
            <span
              className={`pill ${
                todayCheckin.screenTimeMin <= state.settings.goalDailyMin
                  ? 'pill-teal'
                  : todayCheckin.screenTimeMin <= state.settings.baselineDailyMin
                    ? 'pill-amber'
                    : 'pill-coral'
              }`}
            >
              {formatMinutes(todayCheckin.screenTimeMin)} hoy
            </span>
          )}
        </div>

        <div style={{ position: 'relative' }}>
          <div className="progress-track" style={{ height: 12 }}>
            <div
              className={`progress-fill ${
                currentScreenMin !== null && currentScreenMin > state.settings.baselineDailyMin
                  ? 'progress-fill-coral'
                  : currentScreenMin !== null && currentScreenMin > state.settings.goalDailyMin
                    ? 'progress-fill-amber'
                    : ''
              }`}
              style={{ width: `${screenPct}%` }}
            />
          </div>
          <div
            title={`Meta: ${formatMinutes(state.settings.goalDailyMin)}`}
            style={{
              position: 'absolute',
              top: -3,
              left: `${goalPct}%`,
              width: 2,
              height: 18,
              background: '#f8fafc',
              opacity: 0.75,
            }}
          />
        </div>

        <div className="row" style={{ flexWrap: 'wrap' }}>
          <label className="row tiny" style={{ gap: 6 }}>
            <span>Horas:</span>
            <input
              type="number"
              min={0}
              max={23}
              className="input"
              style={{ width: 70, padding: '7px 10px' }}
              value={hoursInput}
              onChange={(e) => setHoursInput(Math.max(0, Math.min(23, Number(e.target.value) || 0)))}
            />
          </label>
          <label className="row tiny" style={{ gap: 6 }}>
            <span>Min:</span>
            <input
              type="number"
              min={0}
              max={59}
              step={5}
              className="input"
              style={{ width: 74, padding: '7px 10px' }}
              value={minsInput}
              onChange={(e) => setMinsInput(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
            />
          </label>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginLeft: 'auto', padding: '8px 14px' }}
            onClick={handleSaveScreenTime}
          >
            {todayCheckin ? 'Actualizar registro' : 'Guardar (+40 XP)'}
          </button>
        </div>
      </div>

      {/* Daily quests */}
      <div className="card stack">
        <div className="row-between">
          <div className="row">
            <Sparkles size={18} color="var(--accent-amber)" />
            <h2 style={{ fontSize: 17 }}>Misiones de hoy</h2>
          </div>
          <span className="tiny">
            {quests.filter((q) => q.completed).length}/{quests.length} completadas
          </span>
        </div>

        <div className="stack-sm">
          {quests.map((quest) => {
            const pct = Math.round((quest.current / quest.target) * 100);
            return (
              <div
                key={quest.id}
                className="card-elevated stack-sm"
                style={{
                  borderColor: quest.completed ? 'var(--border-strong)' : 'var(--border-subtle)',
                  opacity: quest.completed ? 0.88 : 1,
                }}
              >
                <div className="row-between">
                  <div className="row">
                    <CheckCircle2
                      size={18}
                      color={quest.completed ? 'var(--accent-teal)' : 'var(--text-muted)'}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{quest.title}</div>
                      <div className="tiny">{quest.description}</div>
                    </div>
                  </div>
                  <span className={`pill ${quest.completed ? 'pill-teal' : 'pill-amber'}`}>
                    +{quest.xpReward} XP
                  </span>
                </div>
                <div className="progress-track" style={{ height: 6 }}>
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
