import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors, spacing, borderRadius} from '../constants/theme';
import {getInstalledApps, InstalledApp} from '../services/nativeBridge';
import {useApp} from '../context/AppContext';

const SUGGESTED_PACKAGES = [
  'com.instagram.android',
  'com.zhiliaoapp.musically',
  'com.twitter.android',
  'com.google.android.youtube',
  'com.reddit.frontpage',
  'com.snapchat.android',
  'com.facebook.katana',
];

interface AppPickerScreenProps {
  onNext: () => void;
  onBack: () => void;
}

export default function AppPickerScreen({onNext, onBack}: AppPickerScreenProps) {
  const {setManagedApps} = useApp();
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadApps = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const installed = await getInstalledApps();
      if (installed.length === 0) {
        setLoadError(
          'No apps were returned. On Android 11+, the app must declare which apps it can see — rebuild after updating the manifest, or tap Retry.',
        );
      }
      const sorted = installed.sort((a, b) => {
          const aIsSuggested = SUGGESTED_PACKAGES.includes(a.packageName);
          const bIsSuggested = SUGGESTED_PACKAGES.includes(b.packageName);
          if (aIsSuggested && !bIsSuggested) {return -1;}
          if (!aIsSuggested && bIsSuggested) {return 1;}
          return a.appName.localeCompare(b.appName);
        });
        setApps(sorted);

        const preselected = new Set<string>();
        installed.forEach(app => {
          if (SUGGESTED_PACKAGES.includes(app.packageName)) {
            preselected.add(app.packageName);
          }
        });
        setSelected(preselected);
    } catch (e) {
      console.error('Failed to load installed apps:', e);
      setLoadError(
        e instanceof Error ? e.message : 'Could not load apps. Check logs and rebuild the app.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApps();
  }, []);

  const toggleApp = (pkg: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(pkg)) {
        next.delete(pkg);
      } else {
        next.add(pkg);
      }
      return next;
    });
  };

  const handleNext = async () => {
    await setManagedApps(Array.from(selected));
    onNext();
  };

  const renderApp = ({item}: {item: InstalledApp}) => {
    const isSelected = selected.has(item.packageName);
    const isSuggested = SUGGESTED_PACKAGES.includes(item.packageName);
    return (
      <TouchableOpacity
        style={[styles.appRow, isSelected && styles.appRowSelected]}
        onPress={() => toggleApp(item.packageName)}>
        <View style={styles.appInfo}>
          <Text style={styles.appName}>{item.appName}</Text>
          {isSuggested && (
            <Text style={styles.suggested}>Suggested</Text>
          )}
        </View>
        <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
          {isSelected && <Text style={styles.checkmark}>✓</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Choose apps to manage</Text>
        <Text style={styles.subtitle}>
          MindGate will ask you "why?" before opening these apps.
          You can change this anytime in settings.
        </Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading installed apps...</Text>
        </View>
      ) : loadError ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>{loadError}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadApps}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={apps}
          keyExtractor={item => item.packageName}
          renderItem={renderApp}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <View style={styles.bottom}>
        <Text style={styles.selectedCount}>
          {selected.size} app{selected.size !== 1 ? 's' : ''} selected
        </Text>
        <TouchableOpacity
          style={[styles.button, selected.size === 0 && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={selected.size === 0}>
          <Text style={styles.buttonText}>Continue</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.dots}>
        {[0, 1, 2, 3].map(i => (
          <View key={i} style={[styles.dot, i === 1 && styles.dotActive]} />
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
    marginBottom: spacing.md,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
  },
  errorText: {
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  retryButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.xl,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  appRowSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '08',
  },
  appInfo: {
    flex: 1,
  },
  appName: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  suggested: {
    fontSize: 12,
    color: colors.primary,
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmark: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  bottom: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  selectedCount: {
    textAlign: 'center',
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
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
