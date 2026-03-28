import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors, spacing, borderRadius} from '../constants/theme';
import {useApp} from '../context/AppContext';
import {getInstalledApps, InstalledApp} from '../services/nativeBridge';
import type {Strictness} from '../services/storageService';

const KNOWN_NAMES: Record<string, string> = {
  'com.instagram.android': 'Instagram',
  'com.zhiliaoapp.musically': 'TikTok',
  'com.twitter.android': 'X (Twitter)',
  'com.google.android.youtube': 'YouTube',
  'com.reddit.frontpage': 'Reddit',
  'com.snapchat.android': 'Snapchat',
  'com.facebook.katana': 'Facebook',
};

interface SettingsScreenProps {
  onBack: () => void;
}

export default function SettingsScreen({onBack}: SettingsScreenProps) {
  const {
    apiKey,
    userContext,
    strictness,
    managedPackages,
    pauseUntil,
    updateApiKey,
    updateUserContext,
    updateStrictness,
    setManagedApps,
    pauseFor,
    unpause,
    isPaused,
    clearData,
  } = useApp();

  const [editingApiKey, setEditingApiKey] = useState(apiKey);
  const [editingContext, setEditingContext] = useState(userContext);
  const [showAppPicker, setShowAppPicker] = useState(false);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [selectedPackages, setSelectedPackages] = useState<Set<string>>(
    new Set(managedPackages),
  );
  const [appsLoading, setAppsLoading] = useState(false);

  const strictnessOptions: {value: Strictness; label: string; desc: string}[] = [
    {value: 'gentle', label: 'Gentle', desc: 'Always grants access, just reflects'},
    {value: 'balanced', label: 'Balanced', desc: 'Suggests reconsidering passive intents'},
    {value: 'focused', label: 'Focused', desc: 'More conservative time suggestions'},
  ];

  const loadInstalledApps = async () => {
    setAppsLoading(true);
    try {
      const apps = await getInstalledApps();
      apps.sort((a, b) => a.appName.localeCompare(b.appName));
      setInstalledApps(apps);
    } catch (e) {
      console.error('Failed to load apps:', e);
    }
    setAppsLoading(false);
  };

  const handleOpenAppPicker = () => {
    setSelectedPackages(new Set(managedPackages));
    loadInstalledApps();
    setShowAppPicker(true);
  };

  const toggleApp = (pkg: string) => {
    setSelectedPackages(prev => {
      const next = new Set(prev);
      if (next.has(pkg)) {next.delete(pkg);} else {next.add(pkg);}
      return next;
    });
  };

  const handleSaveApps = async () => {
    await setManagedApps(Array.from(selectedPackages));
    setShowAppPicker(false);
  };

  const handleSaveApiKey = async () => {
    await updateApiKey(editingApiKey.trim());
    Alert.alert('Saved', 'API key updated.');
  };

  const handleSaveContext = async () => {
    await updateUserContext(editingContext.trim());
    Alert.alert('Saved', 'Personal context updated.');
  };

  const handlePause = () => {
    Alert.alert('Pause MindGate', 'How long do you want to pause?', [
      {text: '30 minutes', onPress: () => pauseFor(0.5)},
      {text: '1 hour', onPress: () => pauseFor(1)},
      {text: '2 hours', onPress: () => pauseFor(2)},
      {text: 'Cancel', style: 'cancel'},
    ]);
  };

  const handleClearData = () => {
    Alert.alert(
      'Delete All Data',
      'This will remove all sessions, settings, and preferences. Cannot be undone.',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Delete Everything', style: 'destructive', onPress: clearData},
      ],
    );
  };

  // --- App picker sub-screen ---
  if (showAppPicker) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setShowAppPicker(false)}>
            <Text style={styles.backText}>← Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Manage Tracked Apps</Text>
          <Text style={styles.subtitleText}>
            Select which apps MindGate should ask "why?" before opening.
          </Text>
        </View>

        {appsLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={installedApps}
            keyExtractor={item => item.packageName}
            contentContainerStyle={styles.appList}
            renderItem={({item}) => {
              const isSelected = selectedPackages.has(item.packageName);
              return (
                <TouchableOpacity
                  style={[styles.appRow, isSelected && styles.appRowSelected]}
                  onPress={() => toggleApp(item.packageName)}>
                  <Text style={styles.appName}>{item.appName}</Text>
                  <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
                    {isSelected && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}

        <View style={styles.saveBar}>
          <Text style={styles.selectedCount}>
            {selectedPackages.size} app{selectedPackages.size !== 1 ? 's' : ''} selected
          </Text>
          <TouchableOpacity style={styles.saveAppsButton} onPress={handleSaveApps}>
            <Text style={styles.saveAppsButtonText}>Save Changes</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // --- Main settings screen ---
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Managed Apps */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tracked Apps</Text>
          <View style={styles.card}>
            {managedPackages.length > 0 ? (
              <View style={styles.appsGrid}>
                {managedPackages.map(pkg => (
                  <View key={pkg} style={styles.appChip}>
                    <Text style={styles.appChipText}>
                      {KNOWN_NAMES[pkg] || pkg.split('.').pop()}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyAppsText}>
                No apps being tracked. Add some below.
              </Text>
            )}
            <TouchableOpacity style={styles.manageAppsButton} onPress={handleOpenAppPicker}>
              <Text style={styles.manageAppsButtonText}>
                {managedPackages.length > 0 ? 'Add / Remove Apps' : 'Choose Apps to Track'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Personal Context */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Context</Text>
          <View style={styles.card}>
            <Text style={styles.cardDesc}>
              Shared with Claude to personalize reflections.
            </Text>
            <TextInput
              style={styles.textArea}
              value={editingContext}
              onChangeText={setEditingContext}
              placeholder="Why do you want to be more intentional?"
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={300}
            />
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveContext}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Strictness */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Strictness Level</Text>
          <View style={styles.card}>
            {strictnessOptions.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.strictnessOption,
                  strictness === opt.value && styles.strictnessSelected,
                ]}
                onPress={() => updateStrictness(opt.value)}>
                <View style={styles.radioRow}>
                  <View
                    style={[
                      styles.radio,
                      strictness === opt.value && styles.radioActive,
                    ]}>
                    {strictness === opt.value && <View style={styles.radioDot} />}
                  </View>
                  <View style={styles.radioContent}>
                    <Text style={styles.radioLabel}>{opt.label}</Text>
                    <Text style={styles.radioDesc}>{opt.desc}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Pause Mode */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Override Mode</Text>
          <View style={styles.card}>
            {isPaused() ? (
              <>
                <Text style={styles.pauseActiveText}>
                  Paused until{' '}
                  {new Date(pauseUntil!).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </Text>
                <TouchableOpacity style={styles.unpauseButton} onPress={unpause}>
                  <Text style={styles.unpauseButtonText}>Resume MindGate</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity style={styles.pauseButton} onPress={handlePause}>
                <Text style={styles.pauseButtonText}>Pause MindGate</Text>
              </TouchableOpacity>
            )}
            <Text style={styles.hint}>
              For when you genuinely need unrestricted access. No judgment.
            </Text>
          </View>
        </View>

        {/* API Key */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Claude API Key</Text>
          <View style={styles.card}>
            <TextInput
              style={styles.apiInput}
              value={editingApiKey}
              onChangeText={setEditingApiKey}
              placeholder="sk-ant-..."
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveApiKey}>
              <Text style={styles.saveButtonText}>Save Key</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Data */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data</Text>
          <View style={styles.card}>
            <Text style={styles.cardDesc}>
              All data stays on your device. Only intent evaluations are sent to
              Claude's API.
            </Text>
            <TouchableOpacity style={styles.dangerButton} onPress={handleClearData}>
              <Text style={styles.dangerButtonText}>Delete All Data</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  backText: {fontSize: 15, color: colors.primary, marginBottom: spacing.md},
  title: {fontSize: 28, fontWeight: '700', color: colors.textPrimary},
  subtitleText: {fontSize: 15, color: colors.textSecondary, marginTop: spacing.xs, lineHeight: 22},
  content: {paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl},
  section: {marginBottom: spacing.lg},
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  cardDesc: {fontSize: 14, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.md},
  appsGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md},
  appChip: {
    backgroundColor: colors.primary + '15',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  appChipText: {fontSize: 13, color: colors.primaryDark, fontWeight: '500'},
  emptyAppsText: {fontSize: 15, color: colors.textMuted, marginBottom: spacing.md, textAlign: 'center'},
  manageAppsButton: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  manageAppsButtonText: {color: colors.primary, fontSize: 15, fontWeight: '600'},
  hint: {fontSize: 13, color: colors.textMuted, marginTop: spacing.sm},
  textArea: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
    color: colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
  apiInput: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveButtonText: {color: '#FFF', fontSize: 15, fontWeight: '600'},
  strictnessOption: {
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  strictnessSelected: {backgroundColor: colors.primary + '10'},
  radioRow: {flexDirection: 'row', alignItems: 'flex-start'},
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.textMuted,
    marginRight: spacing.md,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {borderColor: colors.primary},
  radioDot: {width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary},
  radioContent: {flex: 1},
  radioLabel: {fontSize: 16, fontWeight: '600', color: colors.textPrimary},
  radioDesc: {fontSize: 13, color: colors.textSecondary, marginTop: 2},
  pauseButton: {
    borderWidth: 1.5,
    borderColor: colors.passive,
    borderRadius: borderRadius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  pauseButtonText: {color: colors.passive, fontSize: 15, fontWeight: '600'},
  pauseActiveText: {fontSize: 15, color: colors.passive, fontWeight: '500', marginBottom: spacing.md},
  unpauseButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  unpauseButtonText: {color: '#FFF', fontSize: 15, fontWeight: '600'},
  dangerButton: {
    borderWidth: 1.5,
    borderColor: colors.timerExpired,
    borderRadius: borderRadius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  dangerButtonText: {color: colors.timerExpired, fontSize: 15, fontWeight: '600'},
  // App picker styles
  loadingWrap: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  appList: {paddingHorizontal: spacing.lg, paddingBottom: spacing.lg},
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
  appName: {fontSize: 16, fontWeight: '500', color: colors.textPrimary, flex: 1},
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {backgroundColor: colors.primary, borderColor: colors.primary},
  checkmark: {color: '#FFF', fontSize: 14, fontWeight: '700'},
  saveBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceElevated,
  },
  selectedCount: {textAlign: 'center', fontSize: 14, color: colors.textSecondary, marginBottom: spacing.sm},
  saveAppsButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveAppsButtonText: {color: '#FFF', fontSize: 17, fontWeight: '600'},
});
