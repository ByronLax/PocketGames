import { useEffect, useState } from 'react';
import { AppLauncherView } from './AppLauncherView';
import { WebsiteHomeView } from './WebsiteHomeView';

interface HomeViewProps {
  onSelectGame: (slug: string) => void;
}

function detectInstalledAppMode(): boolean {
  if (typeof window === 'undefined') return false;

  // Explicit URL override for easy testing/previewing (?mode=app or ?mode=web)
  const modeParam = new URLSearchParams(window.location.search).get('mode');
  if (modeParam === 'app') return true;
  if (modeParam === 'web') return false;

  // Installed PWA / Web App display modes (Android, Desktop Chrome/Edge, iOS Safari)
  const standaloneQuery =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches;

  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;

  // Native Capacitor wrapper (Play Store / App Store)
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  const isNativeApp = Boolean(cap?.isNativePlatform?.());

  return Boolean(standaloneQuery || iosStandalone || isNativeApp);
}

export function HomeView({ onSelectGame }: HomeViewProps) {
  const [isAppMode, setIsAppMode] = useState<boolean>(() =>
    detectInstalledAppMode(),
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(display-mode: standalone)');
    if (!mq) return;
    const onChange = () => setIsAppMode(detectInstalledAppMode());
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  if (isAppMode) {
    return <AppLauncherView onSelectGame={onSelectGame} />;
  }

  return <WebsiteHomeView onSelectGame={onSelectGame} />;
}
