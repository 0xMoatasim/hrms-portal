import {
  HRMS_COLLECTIONS,
  readStorageJson,
  subscribeStorageKey,
  writeStorageJson,
} from "@/lib/storage";

export const COMMON_TIMEZONES = [
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "Asia/Kolkata", label: "Asia/Kolkata (IST, UTC+05:30)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GST, UTC+04:00)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (SGT, UTC+08:00)" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo (JST, UTC+09:00)" },
  { value: "Europe/London", label: "Europe/London (GMT/BST)" },
  { value: "Europe/Berlin", label: "Europe/Berlin (CET/CEST)" },
  { value: "America/New_York", label: "America/New_York (ET)" },
  { value: "America/Chicago", label: "America/Chicago (CT)" },
  { value: "America/Denver", label: "America/Denver (MT)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (PT)" },
  { value: "Australia/Sydney", label: "Australia/Sydney (AEST/AEDT)" },
];

const DEFAULT_SETTINGS = {
  mode: "auto",
  locationLabel: "",
  timeZone: "",
  latitude: null,
  longitude: null,
  manualDateTime: "",
};

export function getBrowserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function formatLocationFromTimeZone(tz) {
  const parts = tz.split("/");
  const city = parts[parts.length - 1]?.replace(/_/g, " ") || tz;
  const region = parts.length > 1 ? parts[0] : "";
  return region ? `${city}, ${region}` : city;
}

export function getLocationTimeSnapshot() {
  return readStorageJson(HRMS_COLLECTIONS.locationTime, DEFAULT_SETTINGS);
}

export function getLocationTimeServerSnapshot() {
  return DEFAULT_SETTINGS;
}

export function subscribeLocationTime(onStoreChange) {
  return subscribeStorageKey(HRMS_COLLECTIONS.locationTime, onStoreChange);
}

export function writeLocationTimeSettings(next) {
  writeStorageJson(HRMS_COLLECTIONS.locationTime, next);
}

/**
 * Formats a Date in the target IANA timeZone as YYYY-MM-DD.
 */
export function formatDateIsoInTimeZone(date, timeZone) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const y = parts.find((p) => p.type === "year")?.value ?? String(date.getFullYear());
    const m = parts.find((p) => p.type === "month")?.value ?? "01";
    const d = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${y}-${m}-${d}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Formats a Date in the target IANA timeZone as HH:mm (24-hour).
 */
export function formatTimeHmInTimeZone(date, timeZone) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const hh = parts.find((p) => p.type === "hour")?.value ?? "00";
    const mm = parts.find((p) => p.type === "minute")?.value ?? "00";
    return `${hh === "24" ? "00" : hh}:${mm}`;
  } catch {
    return date.toTimeString().slice(0, 5);
  }
}

/**
 * Formats a human-readable date and live time string in the target timeZone.
 */
export function formatDisplayDateTime(date, timeZone) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone,
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZoneName: "short",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function offsetIsoDate(baseIso, deltaDays) {
  const [y, m, d] = baseIso.split("-").map((part) => Number.parseInt(part, 10));
  if (!y || !m || !d) {
    return baseIso;
  }
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}
