import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors, spacing, borderRadius} from '../constants/theme';
import {useApp} from '../context/AppContext';

interface SetIntentionScreenProps {
  onComplete: () => void;
  onBack: () => void;
}

export default function SetIntentionScreen({onComplete, onBack}: SetIntentionScreenProps) {
  const {updateUserContext, updateApiKey, completeOnboarding} = useApp();
  const [intention, setIntention] = useState('');
  const [apiKey, setApiKeyInput] = useState('');

  const handleFinish = async () => {
    if (intention.trim()) {
      await updateUserContext(intention.trim());
    }
    if (apiKey.trim()) {
      await updateApiKey(apiKey.trim());
    }
    await completeOnboarding();
    onComplete();
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Almost there</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your intention (optional)</Text>
            <Text style={styles.cardDesc}>
              Why do you want to be more intentional with your phone? This helps
              MindGate personalize its reflections for you.
            </Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g., I want to spend less time doom-scrolling and more time on my coursework"
              placeholderTextColor={colors.textMuted}
              value={intention}
              onChangeText={setIntention}
              multiline
              maxLength={300}
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Claude API Key</Text>
            <Text style={styles.cardDesc}>
              MindGate uses Claude to reflect on your intentions. Enter your
              Anthropic API key to enable AI-powered reflections.
            </Text>
            <TextInput
              style={styles.apiInput}
              placeholder="sk-ant-..."
              placeholderTextColor={colors.textMuted}
              value={apiKey}
              onChangeText={setApiKeyInput}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
          </View>
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity style={styles.button} onPress={handleFinish}>
            <Text style={styles.buttonText}>Start Using MindGate</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleFinish}>
            <Text style={styles.skipText}>Skip for now</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.dots}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={[styles.dot, i === 3 && styles.dotActive]} />
          ))}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {flex: 1},
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  backText: {
    fontSize: 15,
    color: colors.primary,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  cardDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  textInput: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
    color: colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  apiInput: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
    color: colors.textPrimary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  bottom: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    alignItems: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
  skipText: {
    fontSize: 15,
    color: colors.textMuted,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.lg,
    paddingTop: spacing.sm,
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
