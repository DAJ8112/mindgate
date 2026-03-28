import React, {createContext, useContext, useState, useEffect, useCallback, ReactNode} from 'react';
import * as sm from '../services/sessionManager';
import type {Session} from '../services/storageService';

interface SessionContextType {
  activeSession: Session | null;
  remainingMs: number;
  remainingFormatted: string;
  isExpired: boolean;
  startNewSession: (
    appPackageName: string,
    appDisplayName: string,
    userPurpose: string,
    assessment: 'purposeful' | 'passive' | 'mixed',
    suggestedMinutes: number,
    acceptedMinutes: number,
  ) => Session;
  extend: (additionalMinutes: number, reason: string) => Session | null;
  endEarly: () => Promise<Session | null>;
  acknowledgeExpiry: () => void;
}

const SessionContext = createContext<SessionContextType | null>(null);

export function SessionProvider({children}: {children: ReactNode}) {
  const [activeSession, setActiveSession] = useState<Session | null>(
    sm.getActiveSession(),
  );
  const [remainingMs, setRemainingMs] = useState(sm.getRemainingMs());
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const unsub = sm.subscribe(event => {
      switch (event.type) {
        case 'tick':
          setRemainingMs(event.remainingMs);
          break;
        case 'warning':
          setRemainingMs(event.remainingMs);
          break;
        case 'expired':
          setRemainingMs(0);
          setIsExpired(true);
          break;
        case 'completed':
          setActiveSession(null);
          setRemainingMs(0);
          setIsExpired(false);
          break;
      }
    });
    return unsub;
  }, []);

  const startNewSession = useCallback(
    (
      appPackageName: string,
      appDisplayName: string,
      userPurpose: string,
      assessment: 'purposeful' | 'passive' | 'mixed',
      suggestedMinutes: number,
      acceptedMinutes: number,
    ) => {
      const session = sm.startSession(
        appPackageName,
        appDisplayName,
        userPurpose,
        assessment,
        suggestedMinutes,
        acceptedMinutes,
      );
      setActiveSession(session);
      setIsExpired(false);
      return session;
    },
    [],
  );

  const extend = useCallback((additionalMinutes: number, reason: string) => {
    const session = sm.extendSession(additionalMinutes, reason);
    if (session) {
      setActiveSession(session);
      setIsExpired(false);
    }
    return session;
  }, []);

  const endEarly = useCallback(async () => {
    const session = await sm.endSession(true);
    setActiveSession(null);
    setIsExpired(false);
    return session;
  }, []);

  const acknowledgeExpiry = useCallback(async () => {
    await sm.endSession(false);
    setActiveSession(null);
    setIsExpired(false);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        activeSession,
        remainingMs,
        remainingFormatted: sm.formatTime(remainingMs),
        isExpired,
        startNewSession,
        extend,
        endEarly,
        acknowledgeExpiry,
      }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextType {
  const ctx = useContext(SessionContext);
  if (!ctx) {throw new Error('useSession must be used within SessionProvider');}
  return ctx;
}
