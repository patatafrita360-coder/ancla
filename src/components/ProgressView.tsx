import { useMemo, useState } from 'react';
import { Award, BarChart2, Flame, ShieldCheck } from 'lucide-react';
import type { AnclaState, TriggerType } from '../types/ancla';
import {
  BADGES,
  TRIGGER_LABELS,
  addDaysToKey,
  computeStreak,
  formatMinutes,
  toLocalDateKey,
} from '../data/gamification';

interface ProgressViewProps {
  state: AnclaState;
}

const WEEKDAYS_ES = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export function ProgressView({ state }: ProgressViewProps) {
  const [chartMode, setChartMode] = useState<'impulses' | 'focus'>('impulses');
  const todayKey = toLocalDateKey();
  const streak = computeStreak(state, todayKey);

  const totalResisted = state.impulses.filter((i) => i.outcome === 'resisted').length;
  const totalImpulses = state.impulses.length;
  const resistanceRate = totalImpulses > 0 ? Math.round((totalResisted / totalImpulses) * 100) : 100;
  const totalFocusMin = state.sessions
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + s.durationMin, 0);

  const last7Days = useMemo(() => {
    const days: {
      key: string;
      label: string;
      resisted: number;
      entered: number;
      focusMin: number;
    }[] = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      const key = addDaysToKey(todayKey, offset);
      const [y, m, d] = key.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const dayImpulses = state.impulses.filter((i) => toLocalDateKey(i.timestamp) === key);
      const dayFocus = state.sessions
        .filter((s) => s.completed && toLocalDateKey(s.startedAt) === key)
        .reduce((sum, s) => sum + s.durationMin, 0);
      days.push({
        key,
        label: WEEKDAYS_ES[dt.getDay()],
        resisted: dayImpulses.filter((i) => i.outcome === 'resisted').length,
        entered: dayImpulses.filter((i) => i.outcome === 'entered').length,
        focusMin: dayFocus,
      });
    }
    return days;
  }, [state.impulses, state.sessions, todayKey]);

  const maxChartVal = useMemo(() => {
    if (chartMode === 'impulses') {
      return Math.max(4, ...last7Days.map((d) => d.resisted + d.entered));
    }
    return Math.max(30, ...last7Days.map((d) => d.focusMin));
  }, [chartMode, last7Days]);

  const triggerBreakdown = useMemo(() => {
    const counts: Record<TriggerType, number> = {
      inercia: 0,
      aburrimiento: 0,
      estres: 0,
      procrastinar: 0,
      util: 0,
    };
    state.impulses.forEach((i) => {
      counts[i.trigger] = (counts[i.trigger] ?? 0) + 1;
    });
    return (Object.keys(counts) as TriggerType[])
      .map((key) => ({ key, count: counts[key], ...TRIGGER_LABELS[key] }))
      .sort((a, b) => b.count - a.count);
  }, [state.impulses]);

  const maxTrigger = Math.max(1, ...triggerBreakdown.map((t) => t.count));

  return (
    <div className="stack">
      <div>
        <h1 style={{ fontSize: 23 }}>Tu Progreso</h1>
        <p className="muted">Cada impulso que cortas debilita el hábito del scroll infinito.</p>
      </div>

      {/* KPIs */}
      <div className="grid-2">
        <div className="card stack-sm" style={{ gap: 4 }}>
          <div className="row tiny">
            <ShieldCheck size={14} color="var(--accent-teal)" /> Impulsos vencidos
          </div>
          <div style={{ fontSize: 26, fontWeight: 800 }}>{totalResisted}</div>
          <div className="tiny">Tasa de control: {resistanceRate}%</div>
        </div>

        <div className="card stack-sm" style={{ gap: 4 }}>
          <div className="row tiny">
            <Flame size={14} color="var(--accent-amber)" /> Mejor racha
          </div>
          <div style={{ fontSize: 26, fontWeight: 800 }}>{streak.best} días</div>
          <div className="tiny">Enfoque acumulado: {formatMinutes(totalFocusMin)}</div>
        </div>
      </div>

      {/* 7-day SVG bar chart */}
      <div className="card stack">
        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <div className="row">
            <BarChart2 size={18} color="var(--accent-teal)" />
            <h2 style={{ fontSize: 17 }}>Últimos 7 días</h2>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className={`chip ${chartMode === 'impulses' ? 'selected' : ''}`}
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => setChartMode('impulses')}
            >
              Impulsos
            </button>
            <button
              type="button"
              className={`chip ${chartMode === 'focus' ? 'selected' : ''}`}
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => setChartMode('focus')}
            >
              Enfoque (min)
            </button>
          </div>
        </div>

        <svg viewBox="0 0 350 150" width="100%" role="img" aria-label="Gráfica semanal de Ancla">
          <line x1="12" y1="122" x2="338" y2="122" stroke="rgba(148,163,184,0.2)" strokeWidth="1" />
          {last7Days.map((day, idx) => {
            const x = 22 + idx * 46;
            const barW = 24;
            const totalH =
              chartMode === 'impulses'
                ? Math.round(((day.resisted + day.entered) / maxChartVal) * 96)
                : Math.round((day.focusMin / maxChartVal) * 96);
            const resistedH =
              chartMode === 'impulses'
                ? Math.round((day.resisted / maxChartVal) * 96)
                : totalH;
            const enteredH = Math.max(0, totalH - resistedH);

            return (
              <g key={day.key}>
                <rect
                  x={x}
                  y={26}
                  width={barW}
                  height={96}
                  rx={6}
                  fill="rgba(148,163,184,0.06)"
                />
                {chartMode === 'impulses' ? (
                  <>
                    {enteredH > 0 && (
                      <rect
                        x={x}
                        y={122 - totalH}
                        width={barW}
                        height={enteredH}
                        rx={4}
                        fill="#F59E0B"
                        opacity={0.75}
                      />
                    )}
                    {resistedH > 0 && (
                      <rect
                        x={x}
                        y={122 - resistedH}
                        width={barW}
                        height={resistedH}
                        rx={5}
                        fill="#2DD4BF"
                      />
                    )}
                  </>
                ) : (
                  totalH > 0 && (
                    <rect
                      x={x}
                      y={122 - totalH}
                      width={barW}
                      height={totalH}
                      rx={5}
                      fill="#2DD4BF"
                    />
                  )
                )}
                <text
                  x={x + barW / 2}
                  y={140}
                  textAnchor="middle"
                  fill={day.key === todayKey ? '#2DD4BF' : '#94A3B8'}
                  fontSize="11"
                  fontWeight="700"
                >
                  {day.label}
                </text>
              </g>
            );
          })}
        </svg>

        {chartMode === 'impulses' && (
          <div className="row tiny" style={{ gap: 16 }}>
            <span className="row" style={{ gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#2DD4BF' }} />
              Vencidos
            </span>
            <span className="row" style={{ gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#F59E0B' }} />
              Pase 5 min
            </span>
          </div>
        )}
      </div>

      {/* Trigger breakdown */}
      <div className="card stack">
        <h2 style={{ fontSize: 17 }}>¿Por qué sueles abrir redes?</h2>
        {totalImpulses === 0 ? (
          <p className="muted">
            Cuando uses la Pausa Consciente, aquí verás tus disparadores reales (aburrimiento,
            inercia, estrés...).
          </p>
        ) : (
          <div className="stack-sm">
            {triggerBreakdown.map((item) => (
              <div key={item.key} className="stack-sm" style={{ gap: 4 }}>
                <div className="row-between tiny">
                  <span>
                    {item.emoji} {item.label}
                  </span>
                  <span>{item.count}</span>
                </div>
                <div className="progress-track" style={{ height: 6 }}>
                  <div
                    className="progress-fill progress-fill-amber"
                    style={{ width: `${Math.round((item.count / maxTrigger) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Badges */}
      <div className="card stack">
        <div className="row-between">
          <div className="row">
            <Award size={18} color="var(--accent-amber)" />
            <h2 style={{ fontSize: 17 }}>Insignias</h2>
          </div>
          <span className="tiny">
            {state.unlockedBadges.length}/{BADGES.length} desbloqueadas
          </span>
        </div>

        <div className="grid-2 grid-2-responsive">
          {BADGES.map((badge) => {
            const unlocked = state.unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className="card-elevated row"
                style={{
                  opacity: unlocked ? 1 : 0.45,
                  borderColor: unlocked ? 'var(--border-strong)' : 'var(--border-subtle)',
                }}
              >
                <span style={{ fontSize: 24 }}>{badge.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{badge.title}</div>
                  <div className="tiny">{badge.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
