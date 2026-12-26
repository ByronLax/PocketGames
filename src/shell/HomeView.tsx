import { lazy, Suspense, useEffect, useState } from 'react';

const AppLauncherView = lazy(() =>
  import('./AppLauncherView').then((m) => ({ default: m.AppLauncherView })),
);
const WebsiteHomeView = lazy(() =>
  import('./WebsiteHomeView').then((m) => ({ default: m.WebsiteHomeView })),
);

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

  return (
    <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#070b18' }} />}>
      {isAppMode ? (
        <AppLauncherView onSelectGame={onSelectGame} />
      ) : (
        <WebsiteHomeView onSelectGame={onSelectGame} />
      )}
    </Suspense>
  );
}
