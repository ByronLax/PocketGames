import type { GameStorage } from './types';

export function buildStorageKey(slug: string, name: string): string {
  return `pocketgames.${slug}.${name}`;
}

export function createNamespacedStorage(slug: string): GameStorage {
  const prefix = `pocketgames.${slug}.`;

  return {
    prefix,
    key(name: string): string {
      return `${prefix}${name}`;
    },
    get<T>(name: string, fallback: T): T {
      try {
        const raw = window.localStorage.getItem(`${prefix}${name}`);
        if (raw === null) return fallback;
        return JSON.parse(raw) as T;
      } catch {
        return fallback;
      }
    },
    set<T>(name: string, value: T): void {
      try {
        window.localStorage.setItem(`${prefix}${name}`, JSON.stringify(value));
      } catch {
        // Ignore storage quota or private browsing errors
      }
    },
    remove(name: string): void {
      try {
        window.localStorage.removeItem(`${prefix}${name}`);
      } catch {
        // Ignore storage errors
      }
    },
  };
}
