import React, {createContext, useContext, useState, useEffect, useCallback, ReactNode} from 'react';
import * as storage from '../services/storageService';
import {updateManagedPackages} from '../services/nativeBridge';
import type {Strictness, Session} from '../services/storageService';

interface AppState {
  onboardingComplete: boolean;
  managedPackages: string[];
  apiKey: string;
  userContext: string;
  strictness: Strictness;
  pauseUntil: number | null;
  streakDays: number;
  todaySessions: Session[];
  loading: boolean;
}

interface AppContextType extends AppState {
  completeOnboarding: () => Promise<void>;
  setManagedApps: (packages: string[]) => Promise<void>;
  updateApiKey: (key: string) => Promise<void>;
  updateUserContext: (ctx: string) => Promise<void>;
  updateStrictness: (level: Strictness) => Promise<void>;
  pauseFor: (hours: number) => Promise<void>;
  unpause: () => Promise<void>;
  isPaused: () => boolean;
  refreshSessions: () => Promise<void>;
  clearData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({children}: {children: ReactNode}) {
  const [state, setState] = useState<AppState>({
    onboardingComplete: false,
    managedPackages: [],
    apiKey: '',
    userContext: '',
    strictness: 'balanced',
    pauseUntil: null,
    streakDays: 1,
    todaySessions: [],
    loading: true,
  });

  useEffect(() => {
    (async () => {
      const [
        onboardingComplete,
        managedPackages,
        apiKey,
        userContext,
        strictness,
        pauseUntil,
        streakDays,
        todaySessions,
      ] = await Promise.all([
        storage.isOnboardingComplete(),
        storage.getManagedPackages(),
        storage.getApiKey(),
        storage.getUserContext(),
        storage.getStrictness(),
        storage.getPauseUntil(),
        storage.getStreakDays(),
        storage.getTodaySessions(),
      ]);

      if (managedPackages.length > 0) {
        updateManagedPackages(managedPackages);
      }

      setState({
        onboardingComplete,
        managedPackages,
        apiKey,
        userContext,
        strictness,
        pauseUntil,
        streakDays,
        todaySessions,
        loading: false,
      });
    })();
  }, []);

  const completeOnboarding = useCallback(async () => {
    await storage.setOnboardingComplete();
    setState(s => ({...s, onboardingComplete: true}));
  }, []);

  const setManagedApps = useCallback(async (packages: string[]) => {
    await storage.setManagedPackages(packages);
    updateManagedPackages(packages);
    setState(s => ({...s, managedPackages: packages}));
  }, []);

  const updateApiKey = useCallback(async (key: string) => {
    await storage.setApiKey(key);
    setState(s => ({...s, apiKey: key}));
  }, []);

  const updateUserContext = useCallback(async (ctx: string) => {
    await storage.setUserContext(ctx);
    setState(s => ({...s, userContext: ctx}));
  }, []);

  const updateStrictness = useCallback(async (level: Strictness) => {
    await storage.setStrictness(level);
    setState(s => ({...s, strictness: level}));
  }, []);

  const pauseFor = useCallback(async (hours: number) => {
    const until = Date.now() + hours * 60 * 60 * 1000;
    await storage.setPauseUntil(until);
    setState(s => ({...s, pauseUntil: until}));
  }, []);

  const unpause = useCallback(async () => {
    await storage.clearPause();
    setState(s => ({...s, pauseUntil: null}));
  }, []);

  const isPaused = useCallback(() => {
    if (!state.pauseUntil) {return false;}
    return state.pauseUntil > Date.now();
  }, [state.pauseUntil]);

  const refreshSessions = useCallback(async () => {
    const todaySessions = await storage.getTodaySessions();
    const streakDays = await storage.getStreakDays();
    setState(s => ({...s, todaySessions, streakDays}));
  }, []);

  const clearData = useCallback(async () => {
    await storage.clearAllData();
    setState({
      onboardingComplete: false,
      managedPackages: [],
      apiKey: '',
      userContext: '',
      strictness: 'balanced',
      pauseUntil: null,
      streakDays: 1,
      todaySessions: [],
      loading: false,
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        ...state,
        completeOnboarding,
        setManagedApps,
        updateApiKey,
        updateUserContext,
        updateStrictness,
        pauseFor,
        unpause,
        isPaused,
        refreshSessions,
        clearData,
      }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) {throw new Error('useApp must be used within AppProvider');}
  return ctx;
}
