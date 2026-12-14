/**
 * Client persistence service layer (localStorage + useSyncExternalStore).
 * Swap these collection helpers for MongoDB API calls when connecting a backend database.
 */

export const HRMS_COLLECTIONS = {
  employees: "employee_directory_records_v1",
  authAccounts: "hrms_auth_accounts_v1",
  authSession: "hrms_auth_session_v1",
  hrmsWorkspace: "hrms_workspace_data_v1",
  locationTime: "hrms_location_time_v1",
};

const snapshotCache = new Map();
const listenerMap = new Map();

function getListeners(key) {
  let set = listenerMap.get(key);
  if (!set) {
    set = new Set();
    listenerMap.set(key, set);
  }
  return set;
}

function notifyKey(key) {
  for (const listener of getListeners(key)) {
    listener();
  }
}

export function readStorageJson(key, fallback) {
  if (typeof window === "undefined") {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    const cached = snapshotCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.value;
    }
    const parsed = JSON.parse(raw);
    const value =
      parsed && typeof fallback === "object" && !Array.isArray(fallback) && fallback !== null
        ? { ...fallback, ...parsed }
        : parsed;
    snapshotCache.set(key, { raw, value });
    return value;
  } catch {
    return fallback;
  }
}

export function writeStorageJson(key, value) {
  if (typeof window === "undefined") {
    return;
  }

  const raw = JSON.stringify(value);
  snapshotCache.set(key, { raw, value });

  try {
    window.localStorage.setItem(key, raw);
  } catch {
    // Keep in-memory cache updated if storage quota is exceeded
  }

  notifyKey(key);
}

export function removeStorageKey(key) {
  if (typeof window === "undefined") {
    return;
  }

  snapshotCache.set(key, { raw: null, value: null });

  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }

  notifyKey(key);
}

export function subscribeStorageKey(key, onStoreChange) {
  const listeners = getListeners(key);
  listeners.add(onStoreChange);

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(onStoreChange);
    };
  }

  const handleStorage = (event) => {
    if (event.key === null || event.key === key) {
      snapshotCache.delete(key);
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}
