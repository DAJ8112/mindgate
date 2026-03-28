import uuid from 'react-native-uuid';
import {Session, saveSession} from './storageService';
import {setSessionActive} from './nativeBridge';

export type SessionEventType =
  | 'tick'
  | 'warning'
  | 'expired'
  | 'completed';

export interface SessionEvent {
  type: SessionEventType;
  remainingMs: number;
  session: Session;
}

type SessionListener = (event: SessionEvent) => void;

let currentSession: Session | null = null;
let timerInterval: ReturnType<typeof setInterval> | null = null;
let listeners: SessionListener[] = [];

export function subscribe(listener: SessionListener): () => void {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter(l => l !== listener);
  };
}

function notify(event: SessionEvent) {
  listeners.forEach(l => l(event));
}

export function getActiveSession(): Session | null {
  return currentSession;
}

export function startSession(
  appPackageName: string,
  appDisplayName: string,
  userPurpose: string,
  assessment: 'purposeful' | 'passive' | 'mixed',
  suggestedMinutes: number,
  acceptedMinutes: number,
): Session {
  if (timerInterval) {
    clearInterval(timerInterval);
  }

  const session: Session = {
    id: uuid.v4() as string,
    appPackageName,
    appDisplayName,
    userPurpose,
    assessment,
    suggestedMinutes,
    acceptedMinutes,
    startTime: Date.now(),
    endTime: null,
    completed: false,
    extended: false,
    extensionCount: 0,
    extensionReason: null,
  };

  currentSession = session;
  setSessionActive(true);
  saveSession(session);

  const endTimeMs = session.startTime + acceptedMinutes * 60 * 1000;

  timerInterval = setInterval(() => {
    const remaining = endTimeMs - Date.now();

    if (remaining <= 0) {
      clearInterval(timerInterval!);
      timerInterval = null;
      notify({type: 'expired', remainingMs: 0, session});
      return;
    }

    if (remaining <= 60_000 && remaining > 59_000) {
      notify({type: 'warning', remainingMs: remaining, session});
    }

    notify({type: 'tick', remainingMs: remaining, session});
  }, 1000);

  return session;
}

export function extendSession(additionalMinutes: number, reason: string): Session | null {
  if (!currentSession || !timerInterval) {return null;}

  clearInterval(timerInterval);

  currentSession = {
    ...currentSession,
    acceptedMinutes: currentSession.acceptedMinutes + additionalMinutes,
    extended: true,
    extensionCount: currentSession.extensionCount + 1,
    extensionReason: reason,
  };

  const newEndTimeMs =
    currentSession.startTime + currentSession.acceptedMinutes * 60 * 1000;

  timerInterval = setInterval(() => {
    const remaining = newEndTimeMs - Date.now();

    if (remaining <= 0) {
      clearInterval(timerInterval!);
      timerInterval = null;
      notify({type: 'expired', remainingMs: 0, session: currentSession!});
      return;
    }

    if (remaining <= 60_000 && remaining > 59_000) {
      notify({type: 'warning', remainingMs: remaining, session: currentSession!});
    }

    notify({type: 'tick', remainingMs: remaining, session: currentSession!});
  }, 1000);

  saveSession(currentSession);
  return currentSession;
}

export async function endSession(completedEarly: boolean): Promise<Session | null> {
  if (!currentSession) {return null;}

  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  currentSession = {
    ...currentSession,
    endTime: Date.now(),
    completed: completedEarly,
  };

  setSessionActive(false);
  await saveSession(currentSession);

  const finished = currentSession;
  notify({type: 'completed', remainingMs: 0, session: finished});
  currentSession = null;
  return finished;
}

export function getRemainingMs(): number {
  if (!currentSession) {return 0;}
  const endTimeMs =
    currentSession.startTime + currentSession.acceptedMinutes * 60 * 1000;
  return Math.max(0, endTimeMs - Date.now());
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
