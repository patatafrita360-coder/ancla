import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Lock, Play, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import type { FocusSession } from '../types/ancla';
import { ambientAudio, type AmbientSoundId } from '../utils/ambientAudio';

interface FocusTimerProps {
  presetMinutes?: number | null;
  onClearPreset: () => void;
  onSessionStateChange: (active: boolean) => void;
  onCompleteSession: (session: Omit<FocusSession, 'id' | 'xpEarned'>) => void;
}

const PRESETS = [15, 25, 45, 60];
const TAGS = ['Estudiar', 'Trabajar', 'Leer', 'Sin pantallas', 'Antes de dormir'];
const SOUNDS: { id: AmbientSoundId; label: string }[] = [
  { id: 'none', label: 'Silencio' },
  { id: 'rain', label: 'Lluvia' },
  { id: 'brown', label: 'Ruido marrón' },
  { id: 'waves', label: 'Oleaje' },
];

const STRICT_PHRASE = 'rompo mi enfoque';

export function FocusTimer({
  presetMinutes,
  onClearPreset,
  onSessionStateChange,
  onCompleteSession,
}: FocusTimerProps) {
  const [durationMin, setDurationMin] = useState(25);
  const [tag, setTag] = useState(TAGS[0]);
  const [strictMode, setStrictMode] = useState(true);
  const [sound, setSound] = useState<AmbientSoundId>('none');
  const [volume, setVolume] = useState(0.45);

  const [status, setStatus] = useState<'idle' | 'running' | 'completed'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [distractions, setDistractions] = useState(0);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelPhrase, setCancelPhrase] = useState('');
  const [lastEarnedXp, setLastEarnedXp] = useState(0);

  const startedAtRef = useRef<string>('');
  const endTimeRef = useRef<number>(0);

  useEffect(() => {
    if (presetMinutes && status === 'idle') {
      setDurationMin(presetMinutes);
      setSecondsLeft(presetMinutes * 60);
      onClearPreset();
    }
  }, [presetMinutes, status, onClearPreset]);

  useEffect(() => {
    onSessionStateChange(status === 'running');
  }, [status, onSessionStateChange]);

  useEffect(() => {
    if (status !== 'running') {
      ambientAudio.stop();
      return undefined;
    }
    ambientAudio.start(sound, volume);
    return undefined;
  }, [sound, status, volume]);

  useEffect(() => {
    return () => {
      ambientAudio.stop();
    };
  }, []);

  // Track tab/app switches during active session
  useEffect(() => {
    if (status !== 'running') return undefined;
    const onVisibility = () => {
      if (document.hidden) {
        setDistractions((prev) => prev + 1);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [status]);

  // Accurate timestamp-based countdown so sleeping tabs stay accurate
  useEffect(() => {
    if (status !== 'running') return undefined;
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(interval);
        ambientAudio.stop();
        ambientAudio.playChime();

        const baseXp = durationMin * 2 + (strictMode ? 25 : 0);
        const bonus = distractions === 0 ? Math.round(baseXp * 0.25) : 0;
        setLastEarnedXp(baseXp + bonus);
        setStatus('completed');

        onCompleteSession({
          startedAt: startedAtRef.current,
          durationMin,
          tag,
          strictMode,
          completed: true,
          distractionsCount: distractions,
        });
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [status, durationMin, strictMode, distractions, tag, onCompleteSession]);

  const startSession = () => {
    const totalSec = durationMin * 60;
    startedAtRef.current = new Date().toISOString();
    endTimeRef.current = Date.now() + totalSec * 1000;
    setSecondsLeft(totalSec);
    setDistractions(0);
    setShowCancelModal(false);
    setCancelPhrase('');
    setStatus('running');
  };

  const confirmCancel = () => {
    if (strictMode && cancelPhrase.trim().toLowerCase() !== STRICT_PHRASE) {
      return;
    }
    ambientAudio.stop();
    setShowCancelModal(false);
    setCancelPhrase('');
    setStatus('idle');
    setSecondsLeft(durationMin * 60);
  };

  const totalSec = durationMin * 60;
  const progress = status === 'running' ? Math.max(0, Math.min(1, 1 - secondsLeft / totalSec)) : 0;
  const radius = 86;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  if (status === 'completed') {
    return (
      <div className="card stack" style={{ textAlign: 'center', alignItems: 'center', padding: 28 }}>
        <div className="brand-logo" style={{ width: 62, height: 62, borderRadius: 20 }}>
          <CheckCircle2 size={30} />
        </div>
        <h1 style={{ fontSize: 25 }}>¡Sesión completada!</h1>
        <p className="muted">
          Completaste <strong>{durationMin} minutos</strong> de <strong>{tag}</strong>.
          {distractions === 0
            ? ' Cero salidas de pantalla: ¡bonus +25% Presencia Total!'
            : ` Cambiaste de pantalla ${distractions} ${distractions === 1 ? 'vez' : 'veces'}.`}
        </p>
        <span className="pill pill-amber" style={{ fontSize: 15, padding: '8px 16px' }}>
          +{lastEarnedXp} XP ganados
        </span>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setStatus('idle');
            setSecondsLeft(durationMin * 60);
          }}
        >
          Listo, volver a preparar otra
        </button>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="card stack">
        <div className="row-between">
          <div>
            <h1 style={{ fontSize: 22 }}>Enfoque Profundo</h1>
            <p className="muted">Bloquea la prisa y entrena tu atención sin interrupciones.</p>
          </div>
          {status === 'running' && (
            <span className={`pill ${strictMode ? 'pill-coral' : 'pill-teal'}`}>
              {strictMode ? 'Ancla Firme' : 'En curso'}
            </span>
          )}
        </div>

        {status === 'idle' ? (
          <>
            <div className="stack-sm">
              <div className="row-between">
                <span style={{ fontWeight: 600, fontSize: 14 }}>Duración</span>
                <span className="pill pill-teal">{durationMin} min</span>
              </div>
              <div className="chip-grid">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`chip ${durationMin === p ? 'selected' : ''}`}
                    onClick={() => setDurationMin(p)}
                  >
                    {p} min
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={5}
                max={120}
                step={5}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
              />
            </div>

            <div className="stack-sm">
              <span style={{ fontWeight: 600, fontSize: 14 }}>¿A qué dedicas este bloque?</span>
              <div className="chip-grid">
                {TAGS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`chip ${tag === item ? 'selected' : ''}`}
                    onClick={() => setTag(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="card-elevated row-between">
              <div className="stack-sm" style={{ gap: 2 }}>
                <div className="row">
                  <Lock size={15} color={strictMode ? 'var(--accent-coral)' : 'var(--text-muted)'} />
                  <span style={{ fontWeight: 700, fontSize: 14 }}>Modo Estricto (Ancla Firme)</span>
                </div>
                <p className="tiny">
                  Exige escribir una frase de confirmación para cancelar + da +25 XP extra.
                </p>
              </div>
              <button
                type="button"
                className={`chip ${strictMode ? 'selected' : ''}`}
                onClick={() => setStrictMode((prev) => !prev)}
              >
                {strictMode ? 'Activado' : 'Opcional'}
              </button>
            </div>

            <div className="stack-sm">
              <div className="row">
                <Volume2 size={16} color="var(--accent-teal)" />
                <span style={{ fontWeight: 600, fontSize: 14 }}>Sonido ambiental offline</span>
              </div>
              <div className="chip-grid">
                {SOUNDS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`chip ${sound === s.id ? 'selected' : ''}`}
                    onClick={() => setSound(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '15px 18px', fontSize: 15 }}
              onClick={startSession}
            >
              <Play size={17} /> Comenzar {durationMin} min de {tag}
            </button>
          </>
        ) : (
          <div className="stack" style={{ alignItems: 'center', padding: '12px 0' }}>
            <span className="pill">{tag}</span>

            <div style={{ position: 'relative', width: 210, height: 210, display: 'grid', placeItems: 'center' }}>
              <svg width="210" height="210" viewBox="0 0 210 210" style={{ transform: 'rotate(-90deg)' }}>
                <circle
                  cx="105"
                  cy="105"
                  r={radius}
                  fill="none"
                  stroke="rgba(148,163,184,0.16)"
                  strokeWidth="12"
                />
                <circle
                  cx="105"
                  cy="105"
                  r={radius}
                  fill="none"
                  stroke="#2DD4BF"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  style={{ transition: 'stroke-dashoffset 0.5s linear' }}
                />
              </svg>
              <div style={{ position: 'absolute', textAlign: 'center' }}>
                <div style={{ fontSize: 42, fontWeight: 800, fontFamily: 'var(--font-display)' }}>
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </div>
                <div className="tiny">
                  {distractions === 0
                    ? 'Presencia intacta (+25% XP)'
                    : `${distractions} ${distractions === 1 ? 'salida' : 'salidas'} detectadas`}
                </div>
              </div>
            </div>

            <div className="card-elevated stack-sm" style={{ width: '100%' }}>
              <div className="row-between">
                <span className="row tiny">
                  {sound === 'none' ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  Sonido de fondo
                </span>
                <div className="chip-grid">
                  {SOUNDS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`chip ${sound === s.id ? 'selected' : ''}`}
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => setSound(s.id)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              {sound !== 'none' && (
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setVolume(next);
                    ambientAudio.setVolume(next);
                  }}
                />
              )}
            </div>

            {!showCancelModal ? (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => setShowCancelModal(true)}
              >
                Abandonar sesión
              </button>
            ) : (
              <div className="card-elevated stack-sm" style={{ width: '100%', borderColor: 'rgba(251,113,133,0.4)' }}>
                <div className="row" style={{ color: 'var(--accent-coral)', fontWeight: 700, fontSize: 14 }}>
                  <ShieldAlert size={16} />
                  {strictMode ? 'Modo Estricto activo' : '¿Seguro que quieres parar?'}
                </div>
                {strictMode ? (
                  <>
                    <p className="tiny">
                      Para salir antes de tiempo, escribe exactamente: <strong>{STRICT_PHRASE}</strong>
                    </p>
                    <input
                      type="text"
                      className="input"
                      placeholder={STRICT_PHRASE}
                      value={cancelPhrase}
                      onChange={(e) => setCancelPhrase(e.target.value)}
                    />
                  </>
                ) : (
                  <p className="tiny">Perderás el progreso de este bloque.</p>
                )}
                <div className="row-between">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setShowCancelModal(false);
                      setCancelPhrase('');
                    }}
                  >
                    Seguir enfocado
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={strictMode && cancelPhrase.trim().toLowerCase() !== STRICT_PHRASE}
                    onClick={confirmCancel}
                  >
                    Confirmar abandono
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
