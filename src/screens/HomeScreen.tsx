import React, {useEffect, useMemo} from 'react';
import {View, Text, StyleSheet, ScrollView, TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors, spacing, borderRadius} from '../constants/theme';
import {useApp} from '../context/AppContext';
import {useSession} from '../context/SessionContext';
import type {Session} from '../services/storageService';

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

function getAppName(pkg: string): string {
  return KNOWN_APP_NAMES[pkg] || pkg;
}

interface HomeScreenProps {
  onOpenSettings: () => void;
}

export default function HomeScreen({onOpenSettings}: HomeScreenProps) {
  const {todaySessions, managedPackages, streakDays, refreshSessions, isPaused} = useApp();
  const {activeSession, remainingFormatted} = useSession();

  useEffect(() => {
    refreshSessions();
  }, [refreshSessions]);

  const stats = useMemo(() => {
    const totalMinutes = todaySessions.reduce((sum, s) => {
      if (s.endTime && s.startTime) {
        return sum + (s.endTime - s.startTime) / 60000;
      }
      return sum;
    }, 0);

    const assessmentCounts = {purposeful: 0, passive: 0, mixed: 0};
    todaySessions.forEach(s => {
      assessmentCounts[s.assessment]++;
    });

    const avgMinutes =
      todaySessions.length > 0 ? totalMinutes / todaySessions.length : 0;

    return {
      totalMinutes: Math.round(totalMinutes),
      sessionCount: todaySessions.length,
      avgMinutes: Math.round(avgMinutes),
      assessmentCounts,
    };
  }, [todaySessions]);

  const recentSessions = todaySessions.slice(-5).reverse();

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Today</Text>
            <Text style={styles.date}>{today}</Text>
          </View>
          <TouchableOpacity onPress={onOpenSettings} style={styles.settingsButton}>
            <Text style={styles.settingsIcon}>⚙</Text>
          </TouchableOpacity>
        </View>

        {/* Pause banner */}
        {isPaused() && (
          <View style={styles.pauseBanner}>
            <Text style={styles.pauseText}>MindGate is paused</Text>
          </View>
        )}

        {/* Active session */}
        {activeSession && (
          <View style={styles.activeSessionCard}>
            <Text style={styles.activeLabel}>Active Session</Text>
            <Text style={styles.activeApp}>{activeSession.appDisplayName}</Text>
            <Text style={styles.activeTimer}>{remainingFormatted}</Text>
            <Text style={styles.activePurpose}>"{activeSession.userPurpose}"</Text>
          </View>
        )}

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.totalMinutes}</Text>
            <Text style={styles.statLabel}>min today</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.sessionCount}</Text>
            <Text style={styles.statLabel}>sessions</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.avgMinutes}</Text>
            <Text style={styles.statLabel}>avg min</Text>
          </View>
        </View>

        {/* Intent breakdown */}
        {stats.sessionCount > 0 && (
          <View style={styles.breakdownCard}>
            <Text style={styles.sectionTitle}>Intent Breakdown</Text>
            <View style={styles.breakdownRow}>
              <IntentBar
                label="Purposeful"
                count={stats.assessmentCounts.purposeful}
                total={stats.sessionCount}
                color={colors.purposeful}
              />
              <IntentBar
                label="Mixed"
                count={stats.assessmentCounts.mixed}
                total={stats.sessionCount}
                color={colors.mixed}
              />
              <IntentBar
                label="Passive"
                count={stats.assessmentCounts.passive}
                total={stats.sessionCount}
                color={colors.passive}
              />
            </View>
          </View>
        )}

        {/* Streak */}
        <View style={styles.streakCard}>
          <Text style={styles.streakValue}>{streakDays}</Text>
          <Text style={styles.streakLabel}>
            day{streakDays !== 1 ? 's' : ''} using MindGate
          </Text>
        </View>

        {/* Managed apps */}
        <View style={styles.managedCard}>
          <Text style={styles.sectionTitle}>Monitoring</Text>
          <View style={styles.appsGrid}>
            {managedPackages.map(pkg => (
              <View key={pkg} style={styles.appChip}>
                <Text style={styles.appChipText}>{getAppName(pkg)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Recent sessions */}
        {recentSessions.length > 0 && (
          <View style={styles.recentCard}>
            <Text style={styles.sectionTitle}>Recent Sessions</Text>
            {recentSessions.map(session => (
              <SessionRow key={session.id} session={session} />
            ))}
          </View>
        )}

        {stats.sessionCount === 0 && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No sessions yet today</Text>
            <Text style={styles.emptyText}>
              Open one of your managed apps and MindGate will ask you "why?" —
              that's where the magic happens.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function IntentBar({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <View style={barStyles.container}>
      <View style={barStyles.labelRow}>
        <View style={[barStyles.dot, {backgroundColor: color}]} />
        <Text style={barStyles.label}>{label}</Text>
        <Text style={barStyles.count}>{count}</Text>
      </View>
      <View style={barStyles.track}>
        <View style={[barStyles.fill, {width: `${pct}%`, backgroundColor: color}]} />
      </View>
    </View>
  );
}

function SessionRow({session}: {session: Session}) {
  const assessmentColor =
    session.assessment === 'purposeful'
      ? colors.purposeful
      : session.assessment === 'passive'
        ? colors.passive
        : colors.mixed;

  const duration = session.endTime
    ? Math.round((session.endTime - session.startTime) / 60000)
    : session.acceptedMinutes;

  const time = new Date(session.startTime).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <View style={rowStyles.container}>
      <View style={[rowStyles.indicator, {backgroundColor: assessmentColor}]} />
      <View style={rowStyles.info}>
        <Text style={rowStyles.appName}>{session.appDisplayName}</Text>
        <Text style={rowStyles.purpose} numberOfLines={1}>
          {session.userPurpose}
        </Text>
      </View>
      <View style={rowStyles.meta}>
        <Text style={rowStyles.duration}>{duration} min</Text>
        <Text style={rowStyles.time}>{time}</Text>
      </View>
    </View>
  );
}

const barStyles = StyleSheet.create({
  container: {marginBottom: spacing.sm},
  labelRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 4},
  dot: {width: 8, height: 8, borderRadius: 4, marginRight: spacing.sm},
  label: {flex: 1, fontSize: 14, color: colors.textSecondary},
  count: {fontSize: 14, fontWeight: '600', color: colors.textPrimary},
  track: {
    height: 6,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {height: 6, borderRadius: 3},
});

const rowStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceElevated,
  },
  indicator: {width: 4, height: 36, borderRadius: 2, marginRight: spacing.md},
  info: {flex: 1},
  appName: {fontSize: 15, fontWeight: '500', color: colors.textPrimary},
  purpose: {fontSize: 13, color: colors.textSecondary, marginTop: 2},
  meta: {alignItems: 'flex-end'},
  duration: {fontSize: 14, fontWeight: '600', color: colors.textPrimary},
  time: {fontSize: 12, color: colors.textMuted, marginTop: 2},
});

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  content: {padding: spacing.lg, paddingTop: spacing.xl},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  greeting: {fontSize: 28, fontWeight: '700', color: colors.textPrimary},
  date: {fontSize: 15, color: colors.textSecondary, marginTop: 2},
  settingsButton: {padding: spacing.sm},
  settingsIcon: {fontSize: 24},
  pauseBanner: {
    backgroundColor: colors.passive + '20',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  pauseText: {color: colors.passive, fontWeight: '600'},
  activeSessionCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  activeLabel: {fontSize: 12, color: '#FFF8', textTransform: 'uppercase', letterSpacing: 1},
  activeApp: {fontSize: 20, fontWeight: '700', color: '#FFF', marginTop: spacing.xs},
  activeTimer: {fontSize: 40, fontWeight: '800', color: '#FFF', marginVertical: spacing.sm},
  activePurpose: {fontSize: 14, color: '#FFFC', fontStyle: 'italic'},
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  statValue: {fontSize: 24, fontWeight: '700', color: colors.primary},
  statLabel: {fontSize: 12, color: colors.textMuted, marginTop: 2},
  breakdownCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  breakdownRow: {},
  streakCard: {
    backgroundColor: colors.primary + '12',
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  streakValue: {fontSize: 28, fontWeight: '800', color: colors.primary},
  streakLabel: {fontSize: 15, color: colors.primaryDark},
  managedCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  appsGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  appChip: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  appChipText: {fontSize: 13, color: colors.textPrimary, fontWeight: '500'},
  recentCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  emptyTitle: {fontSize: 17, fontWeight: '600', color: colors.textPrimary, marginBottom: spacing.sm},
  emptyText: {fontSize: 15, color: colors.textSecondary, textAlign: 'center', lineHeight: 22},
});
