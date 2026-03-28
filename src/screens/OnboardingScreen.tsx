import React, {useState} from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Dimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors, spacing, borderRadius} from '../constants/theme';
import AppPickerScreen from './AppPickerScreen';
import PermissionsScreen from './PermissionsScreen';
import SetIntentionScreen from './SetIntentionScreen';

const {width} = Dimensions.get('window');

interface OnboardingScreenProps {
  onComplete: () => void;
}

export default function OnboardingScreen({onComplete}: OnboardingScreenProps) {
  const [step, setStep] = useState(0);

  if (step === 1) {
    return <AppPickerScreen onNext={() => setStep(2)} onBack={() => setStep(0)} />;
  }
  if (step === 2) {
    return <PermissionsScreen onNext={() => setStep(3)} onBack={() => setStep(1)} />;
  }
  if (step === 3) {
    return <SetIntentionScreen onComplete={onComplete} onBack={() => setStep(2)} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.hero}>
          <Text style={styles.logo}>MindGate</Text>
          <Text style={styles.tagline}>Use your phone with intention</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardText}>
            MindGate doesn't block your apps. It asks you one simple question
            before you open them:
          </Text>
          <Text style={styles.whyText}>Why?</Text>
          <Text style={styles.cardSubtext}>
            That moment of reflection is the whole point. No judgment, no
            punishment — just awareness.
          </Text>
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity style={styles.button} onPress={() => setStep(1)}>
            <Text style={styles.buttonText}>Get Started</Text>
          </TouchableOpacity>

          <View style={styles.dots}>
            {[0, 1, 2, 3].map(i => (
              <View
                key={i}
                style={[styles.dot, i === 0 && styles.dotActive]}
              />
            ))}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.xxl * 1.5,
  },
  logo: {
    fontSize: 42,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  tagline: {
    fontSize: 18,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardText: {
    fontSize: 16,
    color: colors.textPrimary,
    lineHeight: 24,
    textAlign: 'center',
  },
  whyText: {
    fontSize: 36,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
    marginVertical: spacing.lg,
  },
  cardSubtext: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
    textAlign: 'center',
  },
  bottom: {
    paddingBottom: spacing.xl,
    alignItems: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 16,
    width: width - spacing.lg * 2,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textMuted + '40',
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: 24,
  },
});
