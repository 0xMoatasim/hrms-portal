const THEME_STORAGE_KEY = "hrms_theme_mode_v1";
const SERVER_THEME_SNAPSHOT = "light";
const listeners = new Set();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function getThemeSnapshot() {
  if (typeof window === "undefined") {
    return SERVER_THEME_SNAPSHOT;
  }

  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch {
    return SERVER_THEME_SNAPSHOT;
  }
}

export function getThemeServerSnapshot() {
  return SERVER_THEME_SNAPSHOT;
}

export function subscribeTheme(onStoreChange) {
  listeners.add(onStoreChange);

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(onStoreChange);
    };
  }

  const handleStorage = (event) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function setThemeMode(mode) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota errors gracefully
  }

  notifyListeners();
}

export function toggleThemeMode() {
  const next = getThemeSnapshot() === "dark" ? "light" : "dark";
  setThemeMode(next);
}
