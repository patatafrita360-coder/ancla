import type { AnclaState, UserSettings } from '../types/ancla';

const STORAGE_KEY = 'ancla_state_v1';

export const DEFAULT_TRAP_APPS = [
  'TikTok',
  'Instagram',
  'YouTube',
  'X (Twitter)',
  'Reddit',
  'Twitch',
];

export const DEFAULT_SETTINGS: UserSettings = {
  baselineDailyMin: 360, // 6h/día por defecto
  goalDailyMin: 180, // 3h/día meta inicial realista
  pauseSeconds: 10,
  trapApps: DEFAULT_TRAP_APPS,
  onboarded: false,
  deployedUrl: '',
  visitedSetup: false,
};

export function createInitialState(): AnclaState {
  return {
    settings: { ...DEFAULT_SETTINGS },
    xp: 0,
    streakShields: 0,
    impulses: [],
    sessions: [],
    checkins: [],
    completedQuestIdsByDate: {},
    unlockedBadges: [],
  };
}

function normalizeState(raw: Partial<AnclaState> | null | undefined): AnclaState {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  return {
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
      trapApps:
        raw.settings && Array.isArray(raw.settings.trapApps) && raw.settings.trapApps.length > 0
          ? raw.settings.trapApps.filter((a) => typeof a === 'string' && a.trim().length > 0)
          : base.settings.trapApps,
    },
    xp: typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? Math.max(0, raw.xp) : 0,
    streakShields:
      typeof raw.streakShields === 'number' && Number.isFinite(raw.streakShields)
        ? Math.max(0, raw.streakShields)
        : 0,
    impulses: Array.isArray(raw.impulses) ? raw.impulses : [],
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    checkins: Array.isArray(raw.checkins) ? raw.checkins : [],
    completedQuestIdsByDate:
      raw.completedQuestIdsByDate && typeof raw.completedQuestIdsByDate === 'object'
        ? raw.completedQuestIdsByDate
        : {},
    unlockedBadges: Array.isArray(raw.unlockedBadges) ? raw.unlockedBadges : [],
  };
}

export function loadState(): AnclaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return normalizeState(JSON.parse(raw) as Partial<AnclaState>);
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AnclaState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportStateCode(state: AnclaState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `ANCLA1:${btoa(binary)}`;
}

export function importStateCode(code: string): AnclaState {
  const trimmed = code.trim();
  const payload = trimmed.startsWith('ANCLA1:') ? trimmed.slice(7) : trimmed;

  let jsonText = payload;
  if (!payload.startsWith('{')) {
    const binary = atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    jsonText = new TextDecoder().decode(bytes);
  }

  const parsed = JSON.parse(jsonText) as Partial<AnclaState>;
  if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
    throw new Error('Código de sincronización no válido');
  }
  return normalizeState(parsed);
}
