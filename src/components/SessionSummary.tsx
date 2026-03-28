import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {colors, spacing, borderRadius} from '../constants/theme';
import type {Session} from '../services/storageService';

interface SessionSummaryProps {
  session: Session;
  onDone: () => void;
  onExtend: (reason: string) => void;
  canExtend: boolean;
  completedEarly?: boolean;
}

export default function SessionSummary({
  session,
  onDone,
  onExtend,
  canExtend,
  completedEarly = false,
}: SessionSummaryProps) {
  const [showExtend, setShowExtend] = useState(false);
  const [extensionReason, setExtensionReason] = useState('');

  const durationMin = session.endTime
    ? Math.round((session.endTime - session.startTime) / 60000)
    : session.acceptedMinutes;

  const assessmentColor =
    session.assessment === 'purposeful'
      ? colors.purposeful
      : session.assessment === 'passive'
        ? colors.passive
        : colors.mixed;

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        {completedEarly ? (
          <>
            <Text style={styles.emoji}>✨</Text>
            <Text style={styles.title}>Nice — finished with time to spare!</Text>
          </>
        ) : (
          <>
            <Text style={styles.emoji}>⏰</Text>
            <Text style={styles.title}>
              Your {session.acceptedMinutes} minutes are up
            </Text>
          </>
        )}

        <Text style={styles.subtitle}>
          {session.appDisplayName} · {durationMin} min
        </Text>

        <View style={styles.purposeCard}>
          <Text style={styles.purposeLabel}>Your purpose</Text>
          <Text style={styles.purposeText}>"{session.userPurpose}"</Text>
          <View style={[styles.badge, {backgroundColor: assessmentColor + '20'}]}>
            <Text style={[styles.badgeText, {color: assessmentColor}]}>
              {session.assessment}
            </Text>
          </View>
        </View>

        <Text style={styles.question}>
          Did you accomplish what you came for?
        </Text>

        {!showExtend ? (
          <View style={styles.actions}>
            <TouchableOpacity style={styles.doneButton} onPress={onDone}>
              <Text style={styles.doneButtonText}>Yes, I'm done</Text>
            </TouchableOpacity>
            {canExtend && !completedEarly && (
              <TouchableOpacity
                style={styles.extendButton}
                onPress={() => setShowExtend(true)}>
                <Text style={styles.extendButtonText}>
                  I need more time
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.extendSection}>
            <TextInput
              style={styles.extendInput}
              placeholder="Why do you need more time?"
              placeholderTextColor={colors.textMuted}
              value={extensionReason}
              onChangeText={setExtensionReason}
              autoFocus
            />
            <TouchableOpacity
              style={[
                styles.doneButton,
                extensionReason.trim().length === 0 && styles.buttonDisabled,
              ]}
              disabled={extensionReason.trim().length === 0}
              onPress={() => onExtend(extensionReason.trim())}>
              <Text style={styles.doneButtonText}>Request Extension</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowExtend(false)}>
              <Text style={styles.cancelButtonText}>Never mind</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlayBackground,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  card: {
    width: '88%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  emoji: {fontSize: 36, marginBottom: spacing.md},
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  purposeCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    width: '100%',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  purposeLabel: {
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  purposeText: {
    fontSize: 15,
    color: colors.textPrimary,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  badgeText: {fontSize: 12, fontWeight: '600', textTransform: 'capitalize'},
  question: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  actions: {width: '100%'},
  doneButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  doneButtonText: {color: '#FFF', fontSize: 16, fontWeight: '600'},
  extendButton: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  extendButtonText: {
    fontSize: 15,
    color: colors.textMuted,
  },
  extendSection: {width: '100%'},
  extendInput: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  buttonDisabled: {opacity: 0.4},
  cancelButton: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  cancelButtonText: {fontSize: 14, color: colors.textMuted},
});
