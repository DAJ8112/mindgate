import React, {useEffect, useState, useCallback, useRef} from 'react';
import {StatusBar, ActivityIndicator, View, StyleSheet, AppState} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {AppProvider, useApp} from './src/context/AppContext';
import {SessionProvider, useSession} from './src/context/SessionContext';
import {
  onManagedAppLaunched,
  bringAppToFront,
  getPendingIntercept,
} from './src/services/nativeBridge';
import {evaluateIntent, evaluateExtension} from './src/services/claudeApi';
import type {IntentEvaluation} from './src/services/claudeApi';
import type {Session} from './src/services/storageService';
import {colors} from './src/constants/theme';

import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeScreen from './src/screens/HomeScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import OverlayPrompt from './src/components/OverlayPrompt';
import SessionSummary from './src/components/SessionSummary';
import TimerBar from './src/components/TimerBar';

const KNOWN_APP_NAMES: Record<string, string> = {
  'com.instagram.android': 'Instagram',
  'com.zhiliaoapp.musically': 'TikTok',
  'com.twitter.android': 'X (Twitter)',
  'com.google.android.youtube': 'YouTube',
  'com.reddit.frontpage': 'Reddit',
  'com.snapchat.android': 'Snapchat',
  'com.facebook.katana': 'Facebook',
  'com.facebook.orca': 'Messenger',
};

function getAppDisplayName(packageName: string): string {
  return KNOWN_APP_NAMES[packageName] || packageName;
}

type Screen = 'home' | 'settings';

function AppInner() {
  const {
    onboardingComplete,
    loading,
    apiKey,
    userContext,
    strictness,
    isPaused,
    refreshSessions,
  } = useApp();
  const {
    activeSession,
    isExpired,
    startNewSession,
    extend,
    endEarly,
    acknowledgeExpiry,
  } = useSession();

  const [screen, setScreen] = useState<Screen>('home');
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Overlay state
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [interceptedApp, setInterceptedApp] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<IntentEvaluation | null>(null);
  const [lastPurpose, setLastPurpose] = useState('');

  // Session summary state
  const [showSummary, setShowSummary] = useState(false);
  const [summarySession, setSummarySession] = useState<Session | null>(null);
  const [completedEarly, setCompletedEarly] = useState(false);

  useEffect(() => {
    if (!loading) {
      setShowOnboarding(!onboardingComplete);
    }
  }, [loading, onboardingComplete]);

  const showInterceptOverlay = useCallback((packageName: string) => {
    if (isPaused()) {return;}
    if (activeSession) {return;}
    if (overlayVisible) {return;}
    console.log('[MindGate] Intercepted:', packageName);
    setInterceptedApp(packageName);
    setOverlayVisible(true);
    setAiResponse(null);
    setIsAiLoading(false);
    setLastPurpose('');
  }, [isPaused, activeSession, overlayVisible]);

  // Listen for managed app launches via native event
  useEffect(() => {
    const subscription = onManagedAppLaunched((packageName: string) => {
      showInterceptOverlay(packageName);
    });
    return () => subscription.remove();
  }, [showInterceptOverlay]);

  // Also poll for pending intercept when app comes to foreground
  // (fallback if the native event was lost during activity transition)
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'active' && !overlayVisible && !activeSession) {
        try {
          const pkg = await getPendingIntercept();
          if (pkg) {
            showInterceptOverlay(pkg);
          }
        } catch (e) {
          // ignore
        }
      }
    });
    return () => sub.remove();
  }, [overlayVisible, activeSession, showInterceptOverlay]);

  // When timer expires, show summary
  useEffect(() => {
    if (isExpired && activeSession) {
      setSummarySession({...activeSession, endTime: Date.now()});
      setCompletedEarly(false);
      setShowSummary(true);
    }
  }, [isExpired, activeSession]);

  const handleSubmitPurpose = useCallback(
    async (purpose: string) => {
      setLastPurpose(purpose);
      setIsAiLoading(true);

      if (!apiKey) {
        // Fallback when no API key is configured
        setTimeout(() => {
          setAiResponse({
            assessment: 'mixed',
            suggested_minutes: 10,
            reflection: "Let's be intentional with this one.",
            reasoning: 'Set up your Claude API key in Settings for personalized reflections.',
          });
          setIsAiLoading(false);
        }, 800);
        return;
      }

      try {
        const result = await evaluateIntent(
          apiKey,
          getAppDisplayName(interceptedApp || ''),
          purpose,
          userContext,
          strictness,
        );
        setAiResponse(result);
      } catch (err) {
        console.error('[MindGate] Claude API error:', err);
        setAiResponse({
          assessment: 'mixed',
          suggested_minutes: 10,
          reflection: "Let's be intentional with this one.",
          reasoning: 'Could not reach Claude — using a default suggestion.',
        });
      } finally {
        setIsAiLoading(false);
      }
    },
    [apiKey, interceptedApp, userContext, strictness],
  );

  const handleSkip = useCallback(() => {
    setOverlayVisible(false);
    if (interceptedApp) {
      bringAppToFront(interceptedApp);
    }
    setInterceptedApp(null);
    setAiResponse(null);
  }, [interceptedApp]);

  const handleStartSession = useCallback(
    (minutes: number) => {
      if (!interceptedApp) {return;}

      startNewSession(
        interceptedApp,
        getAppDisplayName(interceptedApp),
        lastPurpose,
        aiResponse?.assessment || 'mixed',
        aiResponse?.suggested_minutes || minutes,
        minutes,
      );

      setOverlayVisible(false);
      setAiResponse(null);

      // Launch the target app
      bringAppToFront(interceptedApp);
      setInterceptedApp(null);
      refreshSessions();
    },
    [interceptedApp, lastPurpose, aiResponse, startNewSession, refreshSessions],
  );

  const handleDecline = useCallback(() => {
    setOverlayVisible(false);
    setInterceptedApp(null);
    setAiResponse(null);
  }, []);

  const handleEndEarly = useCallback(async () => {
    const session = await endEarly();
    if (session) {
      setSummarySession(session);
      setCompletedEarly(true);
      setShowSummary(true);
    }
    refreshSessions();
  }, [endEarly, refreshSessions]);

  const handleSummaryDone = useCallback(() => {
    if (!completedEarly) {
      acknowledgeExpiry();
    }
    setShowSummary(false);
    setSummarySession(null);
    refreshSessions();
  }, [completedEarly, acknowledgeExpiry, refreshSessions]);

  const handleExtension = useCallback(
    async (reason: string) => {
      if (!summarySession) {return;}

      let additionalMinutes = 5;

      if (apiKey) {
        try {
          const result = await evaluateExtension(
            apiKey,
            summarySession.appDisplayName,
            summarySession.acceptedMinutes,
            summarySession.userPurpose,
            reason,
          );
          additionalMinutes = result.additional_minutes;
        } catch (err) {
          console.error('[MindGate] Extension API error:', err);
        }
      }

      acknowledgeExpiry();
      extend(additionalMinutes, reason);
      setShowSummary(false);
      setSummarySession(null);

      // Bring the app back to front
      bringAppToFront(summarySession.appPackageName);
    },
    [apiKey, summarySession, acknowledgeExpiry, extend],
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (showOnboarding) {
    return (
      <OnboardingScreen
        onComplete={() => setShowOnboarding(false)}
      />
    );
  }

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {screen === 'home' && (
        <HomeScreen onOpenSettings={() => setScreen('settings')} />
      )}

      {screen === 'settings' && (
        <SettingsScreen onBack={() => setScreen('home')} />
      )}

      {/* Timer bar when session is active */}
      {activeSession && !showSummary && !overlayVisible && (
        <TimerBar onEndEarly={handleEndEarly} />
      )}

      {/* Overlay when managed app is intercepted */}
      {overlayVisible && interceptedApp && (
        <OverlayPrompt
          appName={getAppDisplayName(interceptedApp)}
          onSubmit={handleSubmitPurpose}
          onSkip={handleSkip}
          isLoading={isAiLoading}
          aiResponse={aiResponse}
          onStartSession={handleStartSession}
          onDecline={handleDecline}
        />
      )}

      {/* Session summary when timer expires or user ends early */}
      {showSummary && summarySession && (
        <SessionSummary
          session={summarySession}
          onDone={handleSummaryDone}
          onExtend={handleExtension}
          canExtend={summarySession.extensionCount < 2}
          completedEarly={completedEarly}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <SessionProvider>
          <AppInner />
        </SessionProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
