import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, ShieldCheck, Sparkles, Timer, X } from 'lucide-react';
import type { ImpulseLog, TriggerType } from '../types/ancla';
import { MICRO_ALTERNATIVES, TRIGGER_LABELS, toLocalDateKey } from '../data/gamification';
import { ambientAudio } from '../utils/ambientAudio';

interface PauseFlowProps {
  initialAppName?: string;
  trapApps: string[];
  pauseSeconds: number;
  impulses: ImpulseLog[];
  onRecordImpulse: (entry: Omit<ImpulseLog, 'id' | 'timestamp'>) => void;
  onStartQuickFocus: (minutes: number) => void;
  onClose: () => void;
}

type Step = 'breathe' | 'trigger' | 'choose' | 'resisted' | 'timed_pass';

export function PauseFlow({
  initialAppName,
  trapApps,
  pauseSeconds,
  impulses,
  onRecordImpulse,
  onStartQuickFocus,
  onClose,
}: PauseFlowProps) {
  const [appName, setAppName] = useState(initialAppName || trapApps[0] || 'Redes Sociales');
  const [step, setStep] = useState<Step>('breathe');
  const [secondsLeft, setSecondsLeft] = useState(pauseSeconds);
  const [trigger, setTrigger] = useState<TriggerType>('inercia');
  const [passSecondsLeft, setPassSecondsLeft] = useState(5 * 60);
  const [passExpired, setPassExpired] = useState(false);
  const isInstagram = appName.toLowerCase().includes('instagram');

  const alternative = useMemo(() => {
    const idx = Math.floor(Math.random() * MICRO_ALTERNATIVES.length);
    return MICRO_ALTERNATIVES[idx];
  }, []);

  const todayAttempts = useMemo(() => {
    const todayKey = toLocalDateKey();
    return impulses.filter(
      (i) => toLocalDateKey(i.timestamp) === todayKey && i.appName.toLowerCase() === appName.toLowerCase(),
    ).length;
  }, [impulses, appName]);

  useEffect(() => {
    if (step !== 'breathe') return undefined;
    if (secondsLeft <= 0) {
      setStep('trigger');
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [step, secondsLeft]);

  useEffect(() => {
    if (step !== 'timed_pass') return undefined;
    if (passSecondsLeft <= 0) {
      setPassExpired(true);
      ambientAudio.playChime();
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setPassSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [step, passSecondsLeft]);

  const breathPhaseText =
    secondsLeft > pauseSeconds * 0.6
      ? 'Inhala despacio...'
      : secondsLeft > pauseSeconds * 0.35
        ? 'Sostén un instante...'
        : 'Suelta el aire y la prisa...';

  const handleSelectTrigger = (picked: TriggerType) => {
    setTrigger(picked);
    setStep('choose');
  };

  const handleResist = () => {
    onRecordImpulse({
      appName,
      outcome: 'resisted',
      trigger,
    });
    ambientAudio.playChime();
    setStep('resisted');
  };

  const handleTimedEntry = () => {
    onRecordImpulse({
      appName,
      outcome: 'entered',
      trigger,
      minutesLimit: 5,
    });
    setPassSecondsLeft(5 * 60);
    setPassExpired(false);
    setStep('timed_pass');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="fullscreen-overlay" role="dialog" aria-modal="true" aria-label="Pausa Consciente">
      <div className="overlay-inner stack">
        <div className="row-between">
          <span className="pill pill-teal">
            <ShieldCheck size={14} /> Pausa Consciente · {appName}
          </span>
          {step !== 'breathe' && (
            <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Cerrar pausa">
              <X size={18} />
            </button>
          )}
        </div>

        <div className="card stack">
          {step === 'breathe' && (
            <>
              <div className="stack-sm" style={{ textAlign: 'center' }}>
                <h2 style={{ fontSize: 22 }}>Un segundo antes de abrir {appName}</h2>
                <p className="muted">
                  Hoy ya te frenaste aquí <strong>{todayAttempts}</strong>{' '}
                  {todayAttempts === 1 ? 'vez' : 'veces'}. Respira antes de decidir.
                </p>
              </div>

              {!initialAppName && (
                <div className="chip-grid" style={{ justifyContent: 'center' }}>
                  {trapApps.map((app) => (
                    <button
                      key={app}
                      type="button"
                      className={`chip ${appName === app ? 'selected' : ''}`}
                      onClick={() => setAppName(app)}
                    >
                      {app}
                    </button>
                  ))}
                </div>
              )}

              <div className="breath-stage">
                <div className="breath-orb-wrap">
                  <div className="breath-orb-halo" />
                  <div className="breath-orb-core">
                    <span className="breath-countdown">{secondsLeft}</span>
                  </div>
                </div>
                <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--accent-teal)' }}>
                  {breathPhaseText}
                </div>
                <p className="tiny">
                  La dopamina busca velocidad. 10 segundos bastan para recuperar el control.
                </p>
              </div>
            </>
          )}

          {step === 'trigger' && (
            <>
              <div className="stack-sm">
                <h2 style={{ fontSize: 22 }}>¿Qué te trajo hasta {appName}?</h2>
                <p className="muted">
                  Ponerle nombre al impulso reduce su fuerza casi a la mitad.
                </p>
              </div>

              <div className="stack-sm">
                {(Object.keys(TRIGGER_LABELS) as TriggerType[]).map((key) => {
                  const info = TRIGGER_LABELS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      className="btn btn-secondary"
                      style={{ justifyContent: 'flex-start', padding: '14px 16px' }}
                      onClick={() => handleSelectTrigger(key)}
                    >
                      <span style={{ fontSize: 18 }}>{info.emoji}</span>
                      <span>{info.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 'choose' && (
            <>
              <div className="stack-sm">
                <span className="pill" style={{ alignSelf: 'flex-start' }}>
                  Motivo: {TRIGGER_LABELS[trigger].emoji} {TRIGGER_LABELS[trigger].label}
                </span>
                <h2 style={{ fontSize: 22 }}>Ahora eliges tú, no el algoritmo</h2>
                <p className="muted">
                  Si cierras ahora mismo, cortas el bucle antes de perder 30-45 minutos sin darte
                  cuenta.
                </p>
              </div>

              <div className="stack-sm">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '16px 18px', fontSize: 15 }}
                  onClick={handleResist}
                >
                  <CheckCircle2 size={18} />
                  Cierro y resisto (+35 XP · ~12 min ganados)
                </button>

                <button type="button" className="btn btn-secondary" onClick={handleTimedEntry}>
                  <Clock size={16} />
                  Entrar solo 5 min con alarma
                </button>
              </div>
            </>
          )}

          {step === 'resisted' && (
            <>
              <div className="stack-sm" style={{ textAlign: 'center', alignItems: 'center' }}>
                <div
                  className="brand-logo"
                  style={{ width: 56, height: 56, borderRadius: 18 }}
                >
                  <Sparkles size={26} />
                </div>
                <h2 style={{ fontSize: 24 }}>¡Impulso vencido!</h2>
                <p className="muted">
                  Has sumado <strong>+35 XP</strong> y protegido unos <strong>12 minutos</strong>{' '}
                  de tu vida real.
                </p>
              </div>

              <div className="card-elevated stack-sm">
                <div className="tiny" style={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Haz esto 60 segundos en su lugar
                </div>
                <div style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.45 }}>{alternative}</div>
              </div>

              <div className="grid-2 grid-2-responsive">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onStartQuickFocus(15)}
                >
                  <Timer size={16} /> Enfocarme 15 min
                </button>
                <button type="button" className="btn btn-primary" onClick={onClose}>
                  Volver a mi día
                </button>
              </div>
            </>
          )}

          {step === 'timed_pass' && (
            <>
              <div className="stack-sm" style={{ textAlign: 'center', alignItems: 'center' }}>
                <span className={`pill ${passExpired ? 'pill-coral' : 'pill-amber'}`}>
                  {passExpired ? 'Tiempo agotado' : 'Pase consciente de 5 minutos'}
                </span>
                <h2 style={{ fontSize: 38, fontFamily: 'var(--font-display)' }}>
                  {formatTimer(passSecondsLeft)}
                </h2>
                <p className="muted">
                  {passExpired
                    ? `Ya pasaron tus 5 minutos en ${appName}. Cierra la app ahora antes de que empiece el scroll infinito.`
                    : isInstagram
                      ? 'Pulsa «Entrar en Instagram ahora»: el atajo Ancla pase activa el enfoque Ancla 5 minutos sin bucle; al desactivarse te sacará automáticamente.'
                      : `Deja esta pantalla abierta en segundo plano. Cuando acabe el temporizador sonará una campana suave para recordarte salir de ${appName}.`}
                </p>
              </div>

              {!passExpired && isInstagram && (
                <a
                  className="btn btn-primary"
                  style={{ padding: '16px 18px', fontSize: 15, textDecoration: 'none' }}
                  href="shortcuts://run-shortcut?name=Ancla%20pase"
                >
                  Entrar en Instagram ahora
                </a>
              )}
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                {passExpired ? 'Ya cerré la app' : 'Entendido, volver'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
