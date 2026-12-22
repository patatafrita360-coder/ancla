import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Globe,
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
    if (typeof window === 'undefined') return 'https://tu-ancla.netlify.app/';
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
        <h1 style={{ fontSize: 23 }}>Tus 3 batallas: X y Reels</h1>
        <p className="muted">
          Sin suscripciones ni cuentas de pago: configuración directa para{' '}
          <strong>X en Chrome</strong>, <strong>X en Safari</strong> e{' '}
          <strong>Instagram Reels en iPhone</strong>.
        </p>
      </div>

      {/* Battle 1: X in Chrome (PC) */}
      <div className="card stack">
        <div className="row">
          <div className="brand-logo">
            <Laptop size={18} />
          </div>
          <div>
            <h2 style={{ fontSize: 18 }}>Batalla 1 · X en Chrome (PC)</h2>
            <p className="tiny">Empieza aquí · Te lleva 1 minuto y funciona de inmediato</p>
          </div>
        </div>

        <ol style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.7 }}>
          <li>
            Abre una pestaña nueva en Chrome y ve a <code>chrome://extensions</code>.
          </li>
          <li>
            Activa arriba a la derecha el interruptor <strong>Modo de desarrollador</strong>.
          </li>
          <li>
            Pulsa <strong>Cargar descomprimida</strong> y selecciona la carpeta:
            <div className="code-box" style={{ marginTop: 6 }}>
              C:\Users\Jaime\.gemini\antigravity\scratch\ancla\extension
            </div>
          </li>
          <li>
            ¡Listo! Fija el icono de <strong>Ancla PC</strong> en la barra del navegador.
          </li>
        </ol>

        <div className="card-elevated stack-sm">
          <div style={{ fontWeight: 700, fontSize: 14 }}>Qué te protege automáticamente en Chrome:</div>
          <p className="muted">
            • Intercepta <strong>x.com</strong>, <strong>twitter.com</strong> e{' '}
            <strong>instagram.com/reels</strong> con respiración de 10 segundos.
            <br />• Te da un pase corto de <strong>3 minutos</strong> que vuelve a bloquearte la
            pestaña automáticamente al acabar.
            <br />• Incluye bloques estrictos (15/30/60 min / 2 h) y el botón{' '}
            <strong>“Bloquear hasta mañana (07:00)”</strong> para cortar en seco sin pelear con la
            tentación.
          </p>
        </div>
      </div>

      {/* Battle 2: X in Safari (iPhone) */}
      <div className="card stack">
        <div className="row">
          <div className="brand-logo">
            <Globe size={18} />
          </div>
          <div>
            <h2 style={{ fontSize: 18 }}>Batalla 2 · X en Safari (iPhone)</h2>
            <p className="tiny">Bloqueo real gratis sin afectar al resto de webs en Safari</p>
          </div>
        </div>

        <div className="card-elevated stack-sm">
          <div style={{ fontWeight: 700, fontSize: 14 }}>Opción A · Límite diario (ej. 15 min/día)</div>
          <p className="muted">
            Ve a <strong>Ajustes → Tiempo de uso → Límites de uso de apps → Añadir límite</strong> →
            baja hasta <strong>Sitios web</strong> → añade <code>x.com</code> y{' '}
            <code>twitter.com</code> → elige <strong>15 minutos</strong> al día.
          </p>
        </div>

        <div className="card-elevated stack-sm">
          <div style={{ fontWeight: 700, fontSize: 14 }}>
            Opción B · Bloqueo total en Safari (modo nuclear gratis)
          </div>
          <p className="muted">
            Ve a{' '}
            <strong>
              Ajustes → Tiempo de uso → Restricciones de contenido y privacidad → App Store,
              contenido, web y juegos → Contenido web → Limitar sitios web para adultos → Nunca
              permitir → Añadir sitio web
            </strong>{' '}
            y escribe <code>x.com</code> (y luego <code>twitter.com</code>).
          </p>
          <p className="tiny">
            A diferencia de bloquear todo Safari, esto bloquea únicamente X y deja el resto del
            navegador funcionando normal.
          </p>
        </div>
      </div>

      {/* Battle 3: Instagram Reels (iPhone) */}
      <div className="card stack">
        <div className="row">
          <div className="brand-logo">
            <Smartphone size={18} />
          </div>
          <div>
            <h2 style={{ fontSize: 18 }}>Batalla 3 · Instagram Reels (iPhone)</h2>
            <p className="tiny">Doble truco gratis con la app nativa “Atajos” de Apple</p>
          </div>
        </div>

        <div className="card-elevated stack-sm">
          <div style={{ fontWeight: 700, fontSize: 14 }}>
            Truco 1 · Pausa de 10s al abrir Instagram (sin bucle)
          </div>
          <ol style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.65 }}>
            <li>
              Abre <code>https://patatafrita360-coder.github.io/ancla/</code> en{' '}
              <strong>Safari → Compartir → Añadir a pantalla de inicio</strong> para tener el icono
              de Ancla en tu iPhone.
            </li>
            <li>
              Crea un modo de concentración llamado <strong>Ancla</strong> en{' '}
              <strong>Ajustes → Modos de concentración → + → Personalizado</strong>, permisivo:
              notificaciones de todas las apps y sin personalizar pantallas. Solo sirve de marca
              temporal del pase.
            </li>
            <li>
              Crea un atajo llamado exactamente <strong>Ancla pase</strong>:{' '}
              <strong>Ajustar fecha</strong> (fecha actual + 5 minutos) →{' '}
              <strong>Definir enfoque</strong> (activar <strong>Ancla</strong> hasta esa fecha) →{' '}
              <strong>Abrir app → Instagram</strong>.
            </li>
            <li>
              En <strong>Atajos → Automatización → + → App → Instagram → Se abre → Ejecutar
              inmediatamente</strong>: <strong>Obtener enfoque actual</strong> →{' '}
              <strong>Si</strong> <strong>Enfoque actual → Nombre → es → Ancla</strong> (toca la
              variable para elegir la propiedad <em>Nombre</em>) →{' '}
              <strong>Detener este atajo</strong> → <strong>Si no</strong> →{' '}
              <strong>Abrir URL</strong> con el enlace de <strong>Instagram Reels</strong> de abajo
              → <strong>Fin del si</strong>.
            </li>
            <li>
              <strong>Expulsión automática a los 5 minutos:</strong> en{' '}
              <strong>Atajos → Automatización → + → Ancla (Modo de concentración) → Al
              desactivarse → Ejecutar inmediatamente</strong>, añade la acción{' '}
              <strong>Ir a la pantalla de inicio</strong> (o <strong>Abrir URL</strong> de Ancla).
              Así el propio iPhone te saca de Reels aunque Safari esté congelado en segundo plano.
            </li>
            <li>
              Al confirmar en Ancla, «Entrar en Instagram ahora» ejecuta <strong>Ancla pase</strong>:
              marca de 5 minutos y entras sin que la automatización te devuelva aquí. Al caducar
              la marca, te saca de la app y la siguiente apertura vuelve a pasar por la pausa.
            </li>
          </ol>
          <p className="tiny">
            Nota: en iOS solo puede haber un modo de concentración activo a la vez; mientras dura el
            pase de 5 min, <strong>Ancla</strong> sustituye temporalmente a <em>No molestar</em> o{' '}
            <em>Sueño</em>.
          </p>
        </div>

        <div className="card-elevated stack-sm">
          <div style={{ fontWeight: 700, fontSize: 14 }}>
            Truco 2 · Reels en blanco y negro automático (brutal contra la dopamina)
          </div>
          <p className="muted">
            Sin poner todo el iPhone en gris, solo cuando abres Instagram:
            <br />1. En <strong>Atajos → Automatización → + → App</strong> → elige{' '}
            <strong>Instagram</strong> → marca <strong>Se abre</strong> y{' '}
            <strong>Ejecutar inmediatamente</strong> → añade la acción{' '}
            <strong>Definir filtros de color → Activar</strong>.
            <br />2. Crea una segunda automatización para <strong>Instagram</strong> → marca{' '}
            <strong>Se cierra</strong> → <strong>Ejecutar inmediatamente</strong> →{' '}
            <strong>Definir filtros de color → Desactivar</strong>.
          </p>
        </div>

        <div className="card-elevated stack-sm">
          <div style={{ fontWeight: 700, fontSize: 14 }}>Truco 3 · Respaldo de Tiempo de uso</div>
          <p className="muted">
            En <strong>Ajustes → Tiempo de uso → Límites de apps → Instagram</strong> añade un tope
            diario realista (ej. 20 min) como segunda barrera.
          </p>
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
              placeholder="https://tu-ancla.netlify.app/"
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
      </div>

      {/* Section 4: Personal Preferences */}
      <div className="card stack">
        <h2 style={{ fontSize: 18 }}>Tus ajustes personales</h2>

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
              placeholder="Añadir app o web (ej. YouTube Shorts)"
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

      {/* Section 5: Backup & Sync */}
      <div className="card stack">
        <div>
          <h2 style={{ fontSize: 18 }}>Sincronizar PC ↔ iPhone o guardar copia</h2>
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
