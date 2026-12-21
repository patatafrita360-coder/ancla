import { useState } from 'react';
import { Anchor, ArrowRight, Plus, Sparkles } from 'lucide-react';
import type { UserSettings } from '../types/ancla';
import { DEFAULT_TRAP_APPS } from '../data/storage';
import { formatMinutes } from '../data/gamification';

interface OnboardingProps {
  initialSettings: UserSettings;
  onFinish: (settings: UserSettings) => void;
}

const SUGGESTED_APPS = [
  ...DEFAULT_TRAP_APPS,
  'Instagram',
  'YouTube Shorts',
  'Reddit',
  'Twitch',
];

export function Onboarding({ initialSettings, onFinish }: OnboardingProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [baselineMin, setBaselineMin] = useState(initialSettings.baselineDailyMin);
  const [goalMin, setGoalMin] = useState(initialSettings.goalDailyMin);
  const [selectedApps, setSelectedApps] = useState<string[]>(initialSettings.trapApps);
  const [customApp, setCustomApp] = useState('');

  const dailySaved = Math.max(30, baselineMin - goalMin);
  const monthlyHours = Math.round((dailySaved * 30) / 60);

  const toggleApp = (app: string) => {
    setSelectedApps((prev) =>
      prev.includes(app) ? prev.filter((item) => item !== app) : [...prev, app],
    );
  };

  const addCustomApp = () => {
    const clean = customApp.trim();
    if (!clean) return;
    if (!selectedApps.includes(clean)) {
      setSelectedApps((prev) => [...prev, clean]);
    }
    setCustomApp('');
  };

  const complete = () => {
    onFinish({
      ...initialSettings,
      baselineDailyMin: baselineMin,
      goalDailyMin: Math.min(goalMin, baselineMin),
      trapApps: selectedApps.length > 0 ? selectedApps : DEFAULT_TRAP_APPS,
      onboarded: true,
    });
  };

  return (
    <div className="fullscreen-overlay">
      <div className="overlay-inner stack">
        <div className="row-between">
          <div className="row">
            <div className="brand-logo">
              <Anchor size={18} />
            </div>
            <span className="brand-name">Ancla</span>
          </div>
          <button type="button" className="btn btn-ghost tiny" onClick={complete}>
            Saltar intro
          </button>
        </div>

        <div className="card stack">
          <div className="row-between">
            <span className="pill pill-teal">Paso {step} de 3</span>
            <span className="tiny">100% gratis · Sin cuenta · Privado</span>
          </div>

          {step === 1 && (
            <>
              <div>
                <h1 style={{ fontSize: 24, marginBottom: 8 }}>
                  Corta el piloto automático de las 6 horas de scroll
                </h1>
                <p className="muted">
                  No se trata de fuerza de voluntad infinita, sino de meter una pequeña pausa antes
                  de caer en el feed infinito.
                </p>
              </div>

              <div className="card-elevated stack-sm">
                <div className="row-between">
                  <span style={{ fontWeight: 600, fontSize: 14 }}>Tu uso actual aproximado</span>
                  <span className="pill pill-amber">{formatMinutes(baselineMin)} / día</span>
                </div>
                <input
                  type="range"
                  min={120}
                  max={600}
                  step={30}
                  value={baselineMin}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setBaselineMin(next);
                    if (goalMin >= next) setGoalMin(Math.max(60, next - 60));
                  }}
                />
                <div className="row-between tiny">
                  <span>2h</span>
                  <span>6h (media habitual)</span>
                  <span>10h</span>
                </div>
              </div>

              <div className="card-elevated stack-sm">
                <div className="row-between">
                  <span style={{ fontWeight: 600, fontSize: 14 }}>Tu primera meta diaria</span>
                  <span className="pill pill-teal">{formatMinutes(goalMin)} / día</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={Math.max(90, baselineMin - 30)}
                  step={30}
                  value={goalMin}
                  onChange={(e) => setGoalMin(Number(e.target.value))}
                />
                <p className="tiny">
                  Mejor bajar poco a poco de forma real que ponerse 30 min imposibles y rendirse.
                </p>
              </div>

              <button type="button" className="btn btn-primary" onClick={() => setStep(2)}>
                Continuar <ArrowRight size={16} />
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h2 style={{ fontSize: 22, marginBottom: 8 }}>
                  ¿Qué apps o webs te atrapan más?
                </h2>
                <p className="muted">
                  Crearemos enlaces rápidos y pausas personalizadas para cada una (listas para usar
                  con Atajos de iPhone y la extensión de PC).
                </p>
              </div>

              <div className="chip-grid">
                {Array.from(new Set([...SUGGESTED_APPS, ...selectedApps])).map((app) => {
                  const selected = selectedApps.includes(app);
                  return (
                    <button
                      key={app}
                      type="button"
                      className={`chip ${selected ? 'selected' : ''}`}
                      onClick={() => toggleApp(app)}
                    >
                      {selected ? '✓ ' : ''}
                      {app}
                    </button>
                  );
                })}
              </div>

              <div className="row">
                <input
                  type="text"
                  className="input"
                  placeholder="Añadir otra app o web (ej. Netflix)"
                  value={customApp}
                  onChange={(e) => setCustomApp(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomApp();
                    }
                  }}
                />
                <button type="button" className="btn btn-secondary" onClick={addCustomApp}>
                  <Plus size={16} />
                </button>
              </div>

              <div className="row-between">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
                  Atrás
                </button>
                <button type="button" className="btn btn-primary" onClick={() => setStep(3)}>
                  Siguiente <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="stack-sm">
                <span className="pill pill-teal" style={{ alignSelf: 'flex-start' }}>
                  <Sparkles size={14} /> Tu proyección
                </span>
                <h2 style={{ fontSize: 26 }}>
                  Vas a recuperar unas{' '}
                  <span style={{ color: 'var(--accent-teal)' }}>{monthlyHours} horas al mes</span>
                </h2>
                <p className="muted">
                  Reduciendo de {formatMinutes(baselineMin)} a {formatMinutes(goalMin)} al día son{' '}
                  <strong>{formatMinutes(dailySaved)} extra cada día</strong> para dormir mejor,
                  estudiar, entrenar o simplemente descansar la cabeza.
                </p>
              </div>

              <div className="card-elevated stack-sm">
                <div style={{ fontWeight: 700, fontSize: 14 }}>Cómo funciona Ancla en iPhone y PC:</div>
                <p className="muted">
                  1. <strong>En iPhone:</strong> frena <strong>Instagram Reels y X en Safari</strong>{' '}
                  combinando Atajos de Apple (pausa de 10s + blanco y negro automático) y los límites
                  nativos de Tiempo de uso.
                </p>
                <p className="muted">
                  2. <strong>En PC:</strong> instalas la extensión incluida en Chrome y te bloquea{' '}
                  <strong>X</strong> con respiración, pases de 3 minutos o bloqueo hasta mañana.
                </p>
              </div>

              <div className="row-between">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>
                  Atrás
                </button>
                <button type="button" className="btn btn-primary" onClick={complete}>
                  Empezar ahora <Anchor size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
