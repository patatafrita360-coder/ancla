import type { AnclaState, TriggerType } from '../types/ancla';

export interface LevelDef {
  level: number;
  title: string;
  minXp: number;
  nextXp: number | null;
}

export const LEVELS: LevelDef[] = [
  { level: 1, title: 'Náufrago', minXp: 0, nextXp: 150 },
  { level: 2, title: 'Vigía', minXp: 150, nextXp: 400 },
  { level: 3, title: 'Timonel', minXp: 400, nextXp: 800 },
  { level: 4, title: 'Navegante', minXp: 800, nextXp: 1400 },
  { level: 5, title: 'Capitán', minXp: 1400, nextXp: 2300 },
  { level: 6, title: 'Faro', minXp: 2300, nextXp: 3600 },
  { level: 7, title: 'Maestro del Presente', minXp: 3600, nextXp: null },
];

export const TRIGGER_LABELS: Record<TriggerType, { label: string; emoji: string }> = {
  inercia: { label: 'Por inercia / sin pensar', emoji: '🌀' },
  aburrimiento: { label: 'Aburrimiento', emoji: '🥱' },
  estres: { label: 'Estrés o cansancio', emoji: '😮‍💨' },
  procrastinar: { label: 'Procrastinando algo', emoji: '⏳' },
  util: { label: 'Algo concreto y útil', emoji: '🎯' },
};

export const MICRO_ALTERNATIVES: string[] = [
  'Bebe un vaso entero de agua fresca ahora mismo.',
  'Mira por la ventana un punto lejano durante 30 segundos para descansar la vista.',
  'Suelta el móvil/ratón, ponte de pie y estira hombros y espalda 20 segundos.',
  'Haz 5 respiraciones profundas: 4s inhalar, 6s exhalar.',
  'Anota en un papel o nota rápida la única cosa importante que quieres terminar hoy.',
  'Lávate la cara con agua fría para cortar el piloto automático.',
  'Ordena 3 objetos que tengas ahora mismo en tu mesa o escritorio.',
  'Envía un mensaje real y breve a alguien que aprecies (sin entrar al feed).',
  'Sal 2 minutos al balcón, terraza o habitación con luz natural.',
  'Cierra los ojos 45 segundos y escucha los sonidos reales a tu alrededor.',
  'Haz 10 sentadillas o camina por el pasillo un minuto para cambiar de estado.',
  'Elige una canción entera y escúchala sin mirar ninguna pantalla.',
];

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  current: number;
  target: number;
  completed: boolean;
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  check: (state: AnclaState) => boolean;
}

export function toLocalDateKey(dateInput: Date | string = new Date()): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toLocalDateKey(dt);
}

export function formatMinutes(totalMin: number): string {
  const mins = Math.max(0, Math.round(totalMin));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function getLevelInfo(xp: number) {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (xp >= lvl.minXp) {
      current = lvl;
    }
  }
  const progressPct =
    current.nextXp === null
      ? 100
      : Math.min(100, Math.round(((xp - current.minXp) / (current.nextXp - current.minXp)) * 100));
  const xpToNext = current.nextXp === null ? 0 : Math.max(0, current.nextXp - xp);
  return {
    ...current,
    progressPct,
    xpToNext,
  };
}

export function isDayActive(state: AnclaState, dateKey: string): boolean {
  const hasResisted = state.impulses.some(
    (item) => item.outcome === 'resisted' && toLocalDateKey(item.timestamp) === dateKey,
  );
  if (hasResisted) return true;

  const hasSession = state.sessions.some(
    (s) => s.completed && toLocalDateKey(s.startedAt) === dateKey,
  );
  if (hasSession) return true;

  const hasGoodCheckin = state.checkins.some(
    (c) => c.date === dateKey && c.screenTimeMin <= state.settings.baselineDailyMin,
  );
  return hasGoodCheckin;
}

export function computeStreak(state: AnclaState, todayKey = toLocalDateKey()): {
  current: number;
  best: number;
  activeToday: boolean;
  shieldActive: boolean;
} {
  const levelInfo = getLevelInfo(state.xp);
  const shieldActive = levelInfo.level >= 3 || state.streakShields > 0;
  const activeToday = isDayActive(state, todayKey);

  // Current streak: count backwards from today if active today, else from yesterday
  let current = 0;
  let cursor = activeToday ? todayKey : addDaysToKey(todayKey, -1);
  let missedUsed = false;

  for (let i = 0; i < 365; i += 1) {
    if (isDayActive(state, cursor)) {
      current += 1;
      cursor = addDaysToKey(cursor, -1);
    } else if (shieldActive && !missedUsed && current > 0 && isDayActive(state, addDaysToKey(cursor, -1))) {
      // Streak shield protects a single missed day inside an ongoing streak
      missedUsed = true;
      cursor = addDaysToKey(cursor, -1);
    } else {
      break;
    }
  }

  // Best streak across recorded dates
  const activeDates = new Set<string>();
  state.impulses.forEach((i) => {
    if (i.outcome === 'resisted') activeDates.add(toLocalDateKey(i.timestamp));
  });
  state.sessions.forEach((s) => {
    if (s.completed) activeDates.add(toLocalDateKey(s.startedAt));
  });
  state.checkins.forEach((c) => {
    if (c.screenTimeMin <= state.settings.baselineDailyMin) activeDates.add(c.date);
  });

  const sorted = Array.from(activeDates).sort();
  let best = current;
  let run = 0;
  let prev: string | null = null;
  for (const key of sorted) {
    if (prev && addDaysToKey(prev, 1) === key) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prev = key;
  }

  return { current, best, activeToday, shieldActive };
}

export function reclaimedMinutes(state: AnclaState): number {
  const focusMin = state.sessions
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + s.durationMin, 0);
  const resistedCount = state.impulses.filter((i) => i.outcome === 'resisted').length;
  // Each resisted doomscroll impulse conservatively saves ~12 minutes
  return focusMin + resistedCount * 12;
}

export function getDailyQuests(state: AnclaState, todayKey = toLocalDateKey()): DailyQuest[] {
  const todayImpulses = state.impulses.filter((i) => toLocalDateKey(i.timestamp) === todayKey);
  const todayResisted = todayImpulses.filter((i) => i.outcome === 'resisted').length;
  const todaySessions = state.sessions.filter(
    (s) => s.completed && toLocalDateKey(s.startedAt) === todayKey,
  ).length;
  const todayCheckin = state.checkins.some((c) => c.date === todayKey);
  const claimed = new Set(state.completedQuestIdsByDate[todayKey] ?? []);

  return [
    {
      id: 'q_pause_once',
      title: 'Usa la Pausa Consciente',
      description: 'Detén el piloto automático al menos 1 vez hoy.',
      xpReward: 25,
      current: Math.min(1, todayImpulses.length),
      target: 1,
      completed: claimed.has('q_pause_once') || todayImpulses.length >= 1,
    },
    {
      id: 'q_resist_3',
      title: 'Vence 3 impulsos hoy',
      description: 'Cierra una app distractora después de respirar 3 veces.',
      xpReward: 50,
      current: Math.min(3, todayResisted),
      target: 3,
      completed: claimed.has('q_resist_3') || todayResisted >= 3,
    },
    {
      id: 'q_focus_1',
      title: 'Completa 1 sesión de enfoque',
      description: 'Dedica un bloque real a estudiar, trabajar o descansar sin feed.',
      xpReward: 45,
      current: Math.min(1, todaySessions),
      target: 1,
      completed: claimed.has('q_focus_1') || todaySessions >= 1,
    },
    {
      id: 'q_checkin',
      title: 'Registra tu tiempo de pantalla',
      description: 'Anota cuántas horas marca hoy tu iPhone o PC.',
      xpReward: 40,
      current: todayCheckin ? 1 : 0,
      target: 1,
      completed: claimed.has('q_checkin') || todayCheckin,
    },
  ];
}

function hasConsecutiveResisted(state: AnclaState, count: number): boolean {
  let run = 0;
  for (const item of state.impulses) {
    if (item.outcome === 'resisted') {
      run += 1;
      if (run >= count) return true;
    } else {
      run = 0;
    }
  }
  return false;
}

export const BADGES: BadgeDef[] = [
  {
    id: 'primera_ancla',
    title: 'Primera Ancla',
    description: 'Resiste tu primer impulso de scroll.',
    icon: '⚓',
    check: (s) => s.impulses.some((i) => i.outcome === 'resisted'),
  },
  {
    id: 'rompe_inercia',
    title: 'Rompe-inercia',
    description: 'Vence 5 impulsos sin caer en el scroll.',
    icon: '🌊',
    check: (s) => s.impulses.filter((i) => i.outcome === 'resisted').length >= 5,
  },
  {
    id: 'mente_firme',
    title: 'Mente Firme',
    description: 'Alcanza 25 impulsos resistidos.',
    icon: '🧭',
    check: (s) => s.impulses.filter((i) => i.outcome === 'resisted').length >= 25,
  },
  {
    id: 'sin_caer',
    title: 'Sin Caer',
    description: 'Resiste 5 impulsos seguidos sin entrar.',
    icon: '🛡️',
    check: (s) => hasConsecutiveResisted(s, 5),
  },
  {
    id: 'enfoque_profundo',
    title: 'Enfoque Profundo',
    description: 'Completa una sesión de 45 minutos o más.',
    icon: '🔭',
    check: (s) => s.sessions.some((sess) => sess.completed && sess.durationMin >= 45),
  },
  {
    id: 'sesion_impecable',
    title: 'Sesión Impecable',
    description: 'Termina una sesión con 0 distracciones.',
    icon: '✨',
    check: (s) => s.sessions.some((sess) => sess.completed && sess.distractionsCount === 0),
  },
  {
    id: 'modo_estricto',
    title: 'Ancla Firme',
    description: 'Completa una sesión en Modo Estricto.',
    icon: '🔒',
    check: (s) => s.sessions.some((sess) => sess.completed && sess.strictMode),
  },
  {
    id: 'racha_3',
    title: 'Racha de 3 Días',
    description: 'Mantén tu racha activa 3 días seguidos.',
    icon: '🔥',
    check: (s) => computeStreak(s).best >= 3,
  },
  {
    id: 'semana_presente',
    title: 'Semana Presente',
    description: 'Alcanza una racha de 7 días.',
    icon: '🏆',
    check: (s) => computeStreak(s).best >= 7,
  },
  {
    id: 'baja_la_marea',
    title: 'Baja la Marea',
    description: 'Registra un día por debajo de tu meta diaria.',
    icon: '🌅',
    check: (s) => s.checkins.some((c) => c.screenTimeMin <= s.settings.goalDailyMin),
  },
];

export function evaluateBadges(state: AnclaState): string[] {
  const existing = new Set(state.unlockedBadges);
  const newlyUnlocked: string[] = [];
  for (const badge of BADGES) {
    if (!existing.has(badge.id) && badge.check(state)) {
      newlyUnlocked.push(badge.id);
    }
  }
  return newlyUnlocked;
}
