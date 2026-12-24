const HAPTICS_KEY = 'pocketgames.shell.haptics';

export type HapticStyle = 'light' | 'medium' | 'heavy' | 'success';

export function getHapticsEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(HAPTICS_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(HAPTICS_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export function triggerHaptic(style: HapticStyle = 'light'): void {
  if (!getHapticsEnabled()) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    if (style === 'light') navigator.vibrate(10);
    else if (style === 'medium') navigator.vibrate(18);
    else if (style === 'heavy') navigator.vibrate([22, 18, 28]);
    else if (style === 'success') navigator.vibrate([14, 24, 18, 24, 30]);
  } catch {
    // ignore unsupported vibration errors
  }
}
