import type { AppSettings, Solution } from '../types';

const HISTORY_KEY = 'kinetiq.history.v1';
const SAVED_KEY = 'kinetiq.saved.v1';
const SETTINGS_KEY = 'kinetiq.settings.v1';

function read<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The app remains usable when storage is full or blocked.
  }
}

export const loadHistory = () => read<Solution[]>(HISTORY_KEY, []).slice(0, 40);
export const storeHistory = (history: Solution[]) => write(HISTORY_KEY, history.slice(0, 40));
export const loadSavedIds = () => read<string[]>(SAVED_KEY, []);
export const storeSavedIds = (ids: string[]) => write(SAVED_KEY, ids);
export const loadSettings = () => read<AppSettings>(SETTINGS_KEY, { autoScan: true, saveHistory: true });
export const storeSettings = (settings: AppSettings) => write(SETTINGS_KEY, settings);

export function clearStoredHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(SAVED_KEY);
  } catch {
    // Ignore blocked storage.
  }
}
