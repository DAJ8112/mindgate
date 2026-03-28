import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ONBOARDING_COMPLETE: '@mindgate_onboarding_complete',
  MANAGED_PACKAGES: '@mindgate_managed_packages',
  SESSIONS: '@mindgate_sessions',
  USER_CONTEXT: '@mindgate_user_context',
  API_KEY: '@mindgate_api_key',
  STRICTNESS: '@mindgate_strictness',
  PAUSE_UNTIL: '@mindgate_pause_until',
  STREAK_START: '@mindgate_streak_start',
};

export interface Session {
  id: string;
  appPackageName: string;
  appDisplayName: string;
  userPurpose: string;
  assessment: 'purposeful' | 'passive' | 'mixed';
  suggestedMinutes: number;
  acceptedMinutes: number;
  startTime: number;
  endTime: number | null;
  completed: boolean;
  extended: boolean;
  extensionCount: number;
  extensionReason: string | null;
}

export interface ManagedApp {
  packageName: string;
  appName: string;
  selected: boolean;
}

export type Strictness = 'gentle' | 'balanced' | 'focused';

// --- Onboarding ---

export async function isOnboardingComplete(): Promise<boolean> {
  const val = await AsyncStorage.getItem(KEYS.ONBOARDING_COMPLETE);
  return val === 'true';
}

export async function setOnboardingComplete(): Promise<void> {
  await AsyncStorage.setItem(KEYS.ONBOARDING_COMPLETE, 'true');
}

// --- Managed Packages ---

export async function getManagedPackages(): Promise<string[]> {
  const val = await AsyncStorage.getItem(KEYS.MANAGED_PACKAGES);
  return val ? JSON.parse(val) : [];
}

export async function setManagedPackages(packages: string[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.MANAGED_PACKAGES, JSON.stringify(packages));
}

// --- Sessions ---

export async function getSessions(): Promise<Session[]> {
  const val = await AsyncStorage.getItem(KEYS.SESSIONS);
  return val ? JSON.parse(val) : [];
}

export async function saveSession(session: Session): Promise<void> {
  const sessions = await getSessions();
  const idx = sessions.findIndex(s => s.id === session.id);
  if (idx >= 0) {
    sessions[idx] = session;
  } else {
    sessions.push(session);
  }
  await AsyncStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
}

export async function getTodaySessions(): Promise<Session[]> {
  const sessions = await getSessions();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return sessions.filter(s => s.startTime >= todayStart.getTime());
}

export async function getWeekSessions(): Promise<Session[]> {
  const sessions = await getSessions();
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return sessions.filter(s => s.startTime >= weekAgo);
}

export async function clearAllSessions(): Promise<void> {
  await AsyncStorage.setItem(KEYS.SESSIONS, JSON.stringify([]));
}

// --- User Context ---

export async function getUserContext(): Promise<string> {
  const val = await AsyncStorage.getItem(KEYS.USER_CONTEXT);
  return val || '';
}

export async function setUserContext(context: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER_CONTEXT, context);
}

// --- API Key ---

export async function getApiKey(): Promise<string> {
  const val = await AsyncStorage.getItem(KEYS.API_KEY);
  return val || '';
}

export async function setApiKey(key: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.API_KEY, key);
}

// --- Strictness ---

export async function getStrictness(): Promise<Strictness> {
  const val = await AsyncStorage.getItem(KEYS.STRICTNESS);
  return (val as Strictness) || 'balanced';
}

export async function setStrictness(level: Strictness): Promise<void> {
  await AsyncStorage.setItem(KEYS.STRICTNESS, level);
}

// --- Pause Mode ---

export async function getPauseUntil(): Promise<number | null> {
  const val = await AsyncStorage.getItem(KEYS.PAUSE_UNTIL);
  if (!val) {return null;}
  const ts = parseInt(val, 10);
  if (ts > Date.now()) {return ts;}
  await AsyncStorage.removeItem(KEYS.PAUSE_UNTIL);
  return null;
}

export async function setPauseUntil(until: number): Promise<void> {
  await AsyncStorage.setItem(KEYS.PAUSE_UNTIL, until.toString());
}

export async function clearPause(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.PAUSE_UNTIL);
}

// --- Streak ---

export async function getStreakDays(): Promise<number> {
  const start = await AsyncStorage.getItem(KEYS.STREAK_START);
  if (!start) {
    await AsyncStorage.setItem(KEYS.STREAK_START, Date.now().toString());
    return 1;
  }
  const diffMs = Date.now() - parseInt(start, 10);
  return Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

// --- Clear All Data ---

export async function clearAllData(): Promise<void> {
  const allKeys = Object.values(KEYS);
  await AsyncStorage.multiRemove(allKeys);
}
