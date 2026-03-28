import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {colors, spacing, borderRadius} from '../constants/theme';

interface OverlayPromptProps {
  appName: string;
  onSubmit: (purpose: string) => void;
  onSkip: () => void;
  isLoading?: boolean;
  aiResponse?: {
    assessment: 'purposeful' | 'passive' | 'mixed';
    suggested_minutes: number;
    reflection: string;
    reasoning: string;
  } | null;
  onStartSession?: (minutes: number) => void;
  onDecline?: () => void;
}

export default function OverlayPrompt({
  appName,
  onSubmit,
  onSkip,
  isLoading = false,
  aiResponse = null,
  onStartSession,
  onDecline,
}: OverlayPromptProps) {
  const [purpose, setPurpose] = useState('');

  const handleSubmit = () => {
    if (purpose.trim().length > 0) {
      onSubmit(purpose.trim());
    }
  };

  const assessmentColor =
    aiResponse?.assessment === 'purposeful'
      ? colors.purposeful
      : aiResponse?.assessment === 'passive'
        ? colors.passive
        : colors.mixed;

  return (
    <View style={styles.overlay}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.appLabel}>You're opening</Text>
            <Text style={styles.appName}>{appName}</Text>
          </View>

          {!aiResponse && !isLoading && (
            /* Input state */
            <View style={styles.inputSection}>
              <Text style={styles.question}>
                What do you want to do there?
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g., Check a DM from my project partner"
                placeholderTextColor={colors.textMuted}
                value={purpose}
                onChangeText={setPurpose}
                multiline
                maxLength={200}
                autoFocus
              />
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  purpose.trim().length === 0 && styles.submitButtonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={purpose.trim().length === 0}>
                <Text style={styles.submitButtonText}>Reflect</Text>
              </TouchableOpacity>
            </View>
          )}

          {isLoading && (
            /* Loading state */
            <View style={styles.loadingSection}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Thinking...</Text>
            </View>
          )}

          {aiResponse && !isLoading && (
            /* Response state */
            <View style={styles.responseSection}>
              <View
                style={[
                  styles.assessmentBadge,
                  {backgroundColor: assessmentColor + '20'},
                ]}>
                <Text style={[styles.assessmentText, {color: assessmentColor}]}>
                  {aiResponse.assessment}
                </Text>
              </View>

              <Text style={styles.reflection}>{aiResponse.reflection}</Text>

              <View style={styles.timeCard}>
                <Text style={styles.timeLabel}>Suggested time</Text>
                <Text style={styles.timeValue}>
                  {aiResponse.suggested_minutes} min
                </Text>
                <Text style={styles.reasoning}>{aiResponse.reasoning}</Text>
              </View>

              <TouchableOpacity
                style={styles.startButton}
                onPress={() =>
                  onStartSession?.(aiResponse.suggested_minutes)
                }>
                <Text style={styles.startButtonText}>Start Session</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.declineButton}
                onPress={onDecline}>
                <Text style={styles.declineButtonText}>
                  I'll skip this for now
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {!aiResponse && !isLoading && (
            /* Skip option (always visible in input state) */
            <TouchableOpacity style={styles.skipButton} onPress={onSkip}>
              <Text style={styles.skipButtonText}>Skip and open anyway</Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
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
  keyboardView: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  appLabel: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  appName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  inputSection: {
    marginBottom: spacing.md,
  },
  question: {
    fontSize: 17,
    fontWeight: '500',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  textInput: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.4,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingSection: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 15,
    color: colors.textSecondary,
  },
  responseSection: {
    alignItems: 'center',
  },
  assessmentBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginBottom: spacing.md,
  },
  assessmentText: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  reflection: {
    fontSize: 18,
    fontWeight: '500',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 26,
  },
  timeCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    width: '100%',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  timeLabel: {
    fontSize: 12,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  timeValue: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  reasoning: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  startButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  declineButton: {
    paddingVertical: spacing.sm,
  },
  declineButtonText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  skipButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  skipButtonText: {
    fontSize: 14,
    color: colors.textMuted,
  },
});
