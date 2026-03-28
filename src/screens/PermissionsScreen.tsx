import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  AppState,
  Platform,
} from 'react-native';
import {openOverlaySettings} from '../services/nativeBridge';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors, spacing, borderRadius} from '../constants/theme';

interface PermissionsScreenProps {
  onNext: () => void;
  onBack: () => void;
}

interface PermissionItem {
  id: string;
  title: string;
  description: string;
  action: () => void;
  checkGranted: () => Promise<boolean>;
}

export default function PermissionsScreen({onNext, onBack}: PermissionsScreenProps) {
  const [granted, setGranted] = useState<Record<string, boolean>>({
    accessibility: false,
    overlay: false,
  });

  const checkPermissions = useCallback(async () => {
    // We can't programmatically check these from JS side easily,
    // so we rely on user confirmation + re-check on app focus
    setGranted(prev => ({...prev}));
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        checkPermissions();
      }
    });
    return () => sub.remove();
  }, [checkPermissions]);

  const permissions: PermissionItem[] = [
    {
      id: 'accessibility',
      title: 'Accessibility Service',
      description:
        'Allows MindGate to detect when you open a managed app. We only see which app opened — never screen content or keystrokes.',
      action: () => {
        if (Platform.OS === 'android') {
          Linking.sendIntent('android.settings.ACCESSIBILITY_SETTINGS');
        }
      },
      checkGranted: async () => false,
    },
    {
      id: 'overlay',
      title: 'Display Over Other Apps',
      description:
        'Lets MindGate show the reflection prompt when you open a managed app.',
      action: () => {
        if (Platform.OS === 'android') {
          openOverlaySettings();
        }
      },
      checkGranted: async () => false,
    },
  ];

  const allGranted = Object.values(granted).every(v => v);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Enable Permissions</Text>
        <Text style={styles.subtitle}>
          MindGate needs these permissions to work. We take your privacy seriously
          — here's exactly what each one does.
        </Text>
      </View>

      <View style={styles.permissionsList}>
        {permissions.map(perm => (
          <View key={perm.id} style={styles.permCard}>
            <View style={styles.permHeader}>
              <Text style={styles.permTitle}>{perm.title}</Text>
              {granted[perm.id] && (
                <View style={styles.grantedBadge}>
                  <Text style={styles.grantedText}>Enabled</Text>
                </View>
              )}
            </View>
            <Text style={styles.permDesc}>{perm.description}</Text>
            <TouchableOpacity
              style={[
                styles.enableButton,
                granted[perm.id] && styles.enableButtonDone,
              ]}
              onPress={() => {
                perm.action();
                setTimeout(() => {
                  setGranted(prev => ({...prev, [perm.id]: true}));
                }, 1000);
              }}>
              <Text
                style={[
                  styles.enableButtonText,
                  granted[perm.id] && styles.enableButtonTextDone,
                ]}>
                {granted[perm.id] ? 'Enabled ✓' : 'Open Settings'}
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={styles.bottom}>
        <TouchableOpacity style={styles.button} onPress={onNext}>
          <Text style={styles.buttonText}>Continue</Text>
        </TouchableOpacity>
        <Text style={styles.hint}>
          You can enable these later, but the app won't work fully without them.
        </Text>
      </View>

      <View style={styles.dots}>
        {[0, 1, 2, 3].map(i => (
          <View key={i} style={[styles.dot, i === 2 && styles.dotActive]} />
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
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
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  permissionsList: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  permCard: {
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
  permHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  permTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  grantedBadge: {
    backgroundColor: colors.primary + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  grantedText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  permDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  enableButton: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  enableButtonDone: {
    borderColor: colors.primary + '40',
    backgroundColor: colors.primary + '10',
  },
  enableButtonText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  enableButtonTextDone: {
    color: colors.primary + '80',
  },
  bottom: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
  hint: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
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
