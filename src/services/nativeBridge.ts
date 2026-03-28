import {NativeModules, NativeEventEmitter, EmitterSubscription, Platform} from 'react-native';

type MindGateNativeType = {
  updateManagedPackages: (packages: string[]) => void;
  setSessionActive: (active: boolean) => void;
  getInstalledApps: () => Promise<InstalledApp[]>;
  bringAppToFront: (packageName: string) => void;
  getPendingIntercept: () => Promise<string | null>;
  addListener: (eventName: string) => void;
  removeListeners: (count: number) => void;
  openOverlaySettings?: () => void;
};

function getNative(): MindGateNativeType | null {
  const mod = NativeModules.MindGateNative as MindGateNativeType | undefined;
  if (!mod && Platform.OS === 'android') {
    console.warn(
      '[MindGate] MindGateNative module is missing. Rebuild the Android app after native changes.',
    );
  }
  return mod ?? null;
}

const mindGateNativeModule = NativeModules.MindGateNative;
const eventEmitter = new NativeEventEmitter(
  mindGateNativeModule as ConstructorParameters<typeof NativeEventEmitter>[0],
);

export function updateManagedPackages(packages: string[]): void {
  getNative()?.updateManagedPackages(packages);
}

export function setSessionActive(active: boolean): void {
  getNative()?.setSessionActive(active);
}

export interface InstalledApp {
  packageName: string;
  appName: string;
}

export function getInstalledApps(): Promise<InstalledApp[]> {
  const n = getNative();
  if (!n) {
    return Promise.resolve([]);
  }
  return n.getInstalledApps();
}

export function bringAppToFront(packageName: string): void {
  getNative()?.bringAppToFront(packageName);
}

export function getPendingIntercept(): Promise<string | null> {
  const n = getNative();
  if (!n) {
    return Promise.resolve(null);
  }
  return n.getPendingIntercept();
}

/** Opens system "Display over other apps" for this package (Android). */
export function openOverlaySettings(): void {
  getNative()?.openOverlaySettings?.();
}

export function onManagedAppLaunched(
  callback: (packageName: string) => void,
): EmitterSubscription {
  return eventEmitter.addListener('onManagedAppLaunched', callback);
}
