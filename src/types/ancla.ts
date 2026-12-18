export type TriggerType = 'inercia' | 'aburrimiento' | 'estres' | 'procrastinar' | 'util';

export interface ImpulseLog {
  id: string;
  timestamp: string;
  appName: string;
  outcome: 'resisted' | 'entered';
  trigger: TriggerType;
  minutesLimit?: number;
}

export interface FocusSession {
  id: string;
  startedAt: string;
  durationMin: number;
  tag: string;
  strictMode: boolean;
  completed: boolean;
  distractionsCount: number;
  xpEarned: number;
}

export interface DailyCheckin {
  date: string; // YYYY-MM-DD
  screenTimeMin: number;
}

export interface UserSettings {
  baselineDailyMin: number;
  goalDailyMin: number;
  pauseSeconds: number;
  trapApps: string[];
  onboarded: boolean;
  deployedUrl: string;
  visitedSetup: boolean;
}

export interface AnclaState {
  settings: UserSettings;
  xp: number;
  streakShields: number;
  impulses: ImpulseLog[];
  sessions: FocusSession[];
  checkins: DailyCheckin[];
  completedQuestIdsByDate: Record<string, string[]>;
  unlockedBadges: string[];
}

export type AppTab = 'hoy' | 'enfoque' | 'progreso' | 'configurar';
