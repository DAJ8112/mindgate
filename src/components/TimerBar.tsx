import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {colors, spacing, borderRadius} from '../constants/theme';
import {useSession} from '../context/SessionContext';

interface TimerBarProps {
  onEndEarly: () => void;
}

export default function TimerBar({onEndEarly}: TimerBarProps) {
  const {activeSession, remainingMs, remainingFormatted} = useSession();

  if (!activeSession) {return null;}

  const totalMs = activeSession.acceptedMinutes * 60 * 1000;
  const progress = Math.max(0, Math.min(1, remainingMs / totalMs));

  const isWarning = remainingMs <= 60_000 && remainingMs > 0;

  return (
    <View style={styles.container}>
      <View style={styles.bar}>
        <View style={styles.info}>
          <Text style={styles.appName}>{activeSession.appDisplayName}</Text>
          <Text style={[styles.time, isWarning && styles.timeWarning]}>
            {remainingFormatted}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {width: `${progress * 100}%`},
              isWarning && styles.progressWarning,
            ]}
          />
        </View>
        <TouchableOpacity style={styles.doneButton} onPress={onEndEarly}>
          <Text style={styles.doneButtonText}>I'm done</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  bar: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -2},
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  info: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  appName: {fontSize: 15, fontWeight: '600', color: colors.textPrimary},
  time: {fontSize: 18, fontWeight: '700', color: colors.primary},
  timeWarning: {color: colors.timerWarning},
  progressTrack: {
    height: 4,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 2,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    backgroundColor: colors.timerNormal,
    borderRadius: 2,
  },
  progressWarning: {backgroundColor: colors.timerWarning},
  doneButton: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  doneButtonText: {fontSize: 14, color: colors.primary, fontWeight: '500'},
});
