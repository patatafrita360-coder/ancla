import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Laptop,
  Play,
  Plus,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AnclaState, UserSettings } from '../types/ancla';
import { formatMinutes } from '../data/gamification';
import { exportStateCode, importStateCode } from '../data/storage';

interface SetupGuideProps {
  state: AnclaState;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onTestPause: (appName: string) => void;
  onImportState: (next: AnclaState) => void;
  onResetAll: () => void;
  onNotify: (msg: string) => void;
}

export function SetupGuide({
  state,
  onUpdateSettings,
  onTestPause,
  onImportState,
  onResetAll,
  onNotify,
}: SetupGuideProps) {
  const defaultOrigin = useMemo(() => {
    if (typeof window === 'undefined') return 'https://patatafrita360-coder.github.io/ancla/';
    return `${window.location.origin}${window.location.pathname}`;
  }, []);

  const [baseUrlInput, setBaseUrlInput] = useState(state.settings.deployedUrl || defaultOrigin);
  const [copiedApp, setCopiedApp] = useState<string | null>(null);
  const [newAppName, setNewAppName] = useState('');
  const [syncInput, setSyncInput] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const isLocalhost =
    baseUrlInput.includes('localhost') ||
    baseUrlInput.includes('127.0.0.1') ||
    baseUrlInput.startsWith('http://');

  const buildPauseUrl = (app: string) => {
    const cleanBase = (baseUrlInput.trim() || defaultOrigin).split('?')[0];
    const separator = cleanBase.endsWith('/') ? '' : '/';
    return `${cleanBase}${separator}?pausa=${encodeURIComponent(app)}`;
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedApp(label);
      onNotify(`Copiado: ${label}`);
      window.setTimeout(() => setCopiedApp(null), 1800);
    } catch {
      onNotify('No se pudo copiar automáticamente; selecciona el enlace manual.');
    }
  };

  const addApp = () => {
    const clean = newAppName.trim();
    if (!clean) return;
    if (!state.settings.trapApps.includes(clean)) {
      onUpdateSettings({ trapApps: [...state.settings.trapApps, clean] });
    }
    setNewAppName('');
  };

  const removeApp = (app: string) => {
    if (state.settings.trapApps.length <= 1) return;
    onUpdateSettings({ trapApps: state.settings.trapApps.filter((a) => a !== app) });
  };

  const handleCopySyncCode = () => {
    const code = exportStateCode(state);
    void copyText(code, 'Código de sincronización');
  };

  const handleApplySyncCode = () => {
    try {
      const parsed = importStateCode(syncInput);
      onImportState(parsed);
      setSyncInput('');
      onNotify('Progreso restaurado correctamente.');
    } catch {
      onNotify('El código o JSON no es válido.');
    }
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ancla-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Copia de seguridad descargada.');
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = importStateCode(String(reader.result || ''));
        onImportState(parsed);
        onNotify('Copia importada con éxito.');
      } catch {
        onNotify('Archivo de copia no válido.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="stack">
      <div>
        <h1 style={{ fontSize: 23 }}>Configurar iPhone, PC y Ajustes</h1>
        <p className="muted">
          Sin suscripciones ni cuentas de pago: conecta las herramientas gratuitas de tu iPhone y
          tu navegador.
        </p>
      </div>

      {/* Section 1: iPhone Automation */}
      <div className="card stack">
        <div className="row">
          <div className="brand-logo">
            <Smartphone size={18} />
          </div>
          <div>
            <h2 style={{ fontSize: 18 }}>1. Freno automático en iPhone (gratis)</h2>
            <p className="tiny">Usando la app nativa “Atajos” (Shortcuts) de Apple</p>
          </div>
        </div>

        <div className="card-elevated stack-sm">
          <div style={{ fontWeight: 700, fontSize: 14 }}>Pasos en tu iPhone (solo 2 minutos):</div>
          <ol style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.65 }}>
            <li>
              Abre Safari con esta web publicada en HTTPS, toca <strong>Compartir</strong> →{' '}
              <strong>Añadir a pantalla de inicio</strong> para tener el icono de Ancla.
            </li>
            <li>
              Abre la app <strong>Atajos</strong> → pestaña <strong>Automatización</strong> →{' '}
              <strong>+</strong> → <strong>App</strong>.
            </li>
            <li>
              Elige <strong>TikTok</strong> (o Instagram), marca <strong>Se abre</strong> y{' '}
              <strong>Ejecutar inmediatamente</strong> (sin pedir confirmación).
            </li>
            <li>
              Elige <strong>Nueva automatización en blanco</strong> → Añadir acción →{' '}
              <strong>Abrir URL</strong> y pega el enlace de abajo para esa app.
            </li>
          </ol>
        </div>

        <div className="stack-sm">
          <label className="tiny" htmlFor="deployed-url-input">
            URL pública de tu web Ancla (para que el iPhone la abra desde cualquier sitio):
          </label>
          <div className="row">
            <input
              id="deployed-url-input"
              type="url"
              className="input"
              value={baseUrlInput}
              onChange={(e) => setBaseUrlInput(e.target.value)}
              onBlur={() => onUpdateSettings({ deployedUrl: baseUrlInput.trim() })}
              placeholder="https://patatafrita360-coder.github.io/ancla/"
            />
          </div>
          {isLocalhost && (
            <p className="tiny" style={{ color: 'var(--accent-amber)' }}>
              Estás viendo la app en local. Para usarla en el iPhone fuera de casa, sube la carpeta{' '}
              <code>dist/</code> gratis a Netlify Drop (app.netlify.com/drop) o GitHub Pages y pega
              aquí esa URL HTTPS.
            </p>
          )}
        </div>

        <div className="stack-sm">
          <div style={{ fontWeight: 600, fontSize: 14 }}>Enlaces listos para tus Atajos:</div>
          {state.settings.trapApps.map((app) => {
            const url = buildPauseUrl(app);
            const isCopied = copiedApp === app;
            return (
              <div key={app} className="card-elevated stack-sm" style={{ gap: 8 }}>
                <div className="row-between">
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{app}</span>
                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => onTestPause(app)}
                    >
                      <Play size={13} /> Probar
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '6px 11px', fontSize: 12 }}
                      onClick={() => void copyText(url, app)}
                    >
                      {isCopied ? <Check size={13} /> : <Copy size={13} />}
                      {isCopied ? 'Copiado' : 'Copiar URL'}
                    </button>
                  </div>
                </div>
                <div className="code-box">{url}</div>
              </div>
            );
          })}
        </div>

        <div className="card-elevated stack-sm">
          <div style={{ fontWeight: 700, fontSize: 14 }}>2 trucos extra gratis en iOS:</div>
          <p className="muted">
            • <strong>Escala de grises:</strong> Ajustes → Accesibilidad → Pantalla y tamaño de
            texto → Filtros de color → Escala de grises. Sin colores brillantes el feed aburre en 2
            minutos.
            <br />• <strong>Límites de apps:</strong> Ajustes → Tiempo de uso → Límites de apps (pon
            30 min/día a redes sociales para tener doble barrera).
          </p>
        </div>
      </div>

      {/* Section 2: PC Chrome/Edge Extension */}
      <div className="card stack">
        <div className="row">
          <div className="brand-logo">
            <Laptop size={18} />
          </div>
          <div>
            <h2 style={{ fontSize: 18 }}>2. Bloqueador real en PC (Chrome / Edge / Brave)</h2>
            <p className="tiny">Incluido gratis en la carpeta <code>extension/</code> del proyecto</p>
          </div>
        </div>

        <ol style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.7 }}>
          <li>
            Abre <code>chrome://extensions</code> (o <code>edge://extensions</code>) en tu PC.
          </li>
          <li>
            Activa arriba a la derecha el interruptor <strong>Modo de desarrollador</strong>.
          </li>
          <li>
            Pulsa <strong>Cargar descomprimida</strong> y selecciona la carpeta{' '}
            <code>ancla/extension</code>.
          </li>
          <li>
            ¡Listo! Cada vez que entres en TikTok, Instagram, X, Reddit o YouTube Shorts, la
            extensión te frenará 10 segundos con respiración o bloqueará todo en Modo Estricto.
          </li>
        </ol>
      </div>

      {/* Section 3: Personal Preferences */}
      <div className="card stack">
        <h2 style={{ fontSize: 18 }}>3. Tus ajustes personales</h2>

        <div className="stack-sm">
          <div className="row-between">
            <span style={{ fontSize: 14, fontWeight: 600 }}>Línea base diaria</span>
            <span className="pill">{formatMinutes(state.settings.baselineDailyMin)}</span>
          </div>
          <input
            type="range"
            min={120}
            max={600}
            step={30}
            value={state.settings.baselineDailyMin}
            onChange={(e) => onUpdateSettings({ baselineDailyMin: Number(e.target.value) })}
          />
        </div>

        <div className="stack-sm">
          <div className="row-between">
            <span style={{ fontSize: 14, fontWeight: 600 }}>Meta diaria</span>
            <span className="pill pill-teal">{formatMinutes(state.settings.goalDailyMin)}</span>
          </div>
          <input
            type="range"
            min={60}
            max={480}
            step={15}
            value={state.settings.goalDailyMin}
            onChange={(e) => onUpdateSettings({ goalDailyMin: Number(e.target.value) })}
          />
        </div>

        <div className="stack-sm">
          <span style={{ fontSize: 14, fontWeight: 600 }}>Duración de la respiración</span>
          <div className="chip-grid">
            {[6, 10, 15].map((sec) => (
              <button
                key={sec}
                type="button"
                className={`chip ${state.settings.pauseSeconds === sec ? 'selected' : ''}`}
                onClick={() => onUpdateSettings({ pauseSeconds: sec })}
              >
                {sec} segundos
              </button>
            ))}
          </div>
        </div>

        <div className="stack-sm">
          <span style={{ fontSize: 14, fontWeight: 600 }}>Apps / webs vigiladas</span>
          <div className="chip-grid">
            {state.settings.trapApps.map((app) => (
              <span key={app} className="pill">
                {app}
                {state.settings.trapApps.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Quitar ${app}`}
                    onClick={() => removeApp(app)}
                    style={{ color: 'var(--text-muted)', display: 'inline-flex' }}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
          <div className="row">
            <input
              type="text"
              className="input"
              placeholder="Añadir app (ej. Threads)"
              value={newAppName}
              onChange={(e) => setNewAppName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addApp();
                }
              }}
            />
            <button type="button" className="btn btn-secondary" onClick={addApp}>
              <Plus size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Section 4: Backup & Sync */}
      <div className="card stack">
        <div>
          <h2 style={{ fontSize: 18 }}>4. Sincronizar PC ↔ iPhone o guardar copia</h2>
          <p className="tiny">
            Como Ancla no usa servidores ni cuentas, tus datos viven en tu dispositivo. Puedes
            pasarlos de PC a iPhone con un código rápido.
          </p>
        </div>

        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleCopySyncCode}>
            <Copy size={15} /> Copiar código de progreso
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleDownloadBackup}>
            <Download size={15} /> Descargar .json
          </button>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            <Upload size={15} /> Importar .json
            <input
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
          </label>
        </div>

        <div className="stack-sm">
          <textarea
            className="input"
            rows={3}
            placeholder="Pega aquí un código ANCLA1:... para restaurar tu progreso"
            value={syncInput}
            onChange={(e) => setSyncInput(e.target.value)}
          />
          <div className="row-between">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!syncInput.trim()}
              onClick={handleApplySyncCode}
            >
              <RefreshCw size={15} /> Restaurar código
            </button>

            {!confirmReset ? (
              <button
                type="button"
                className="btn btn-ghost"
                style={{ color: 'var(--accent-coral)' }}
                onClick={() => setConfirmReset(true)}
              >
                <Trash2 size={15} /> Reiniciar datos
              </button>
            ) : (
              <div className="row" style={{ gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                >
                  Confirmar borrado
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
