import { INITIAL_HRMS_DATA } from "@/lib/hrmsSeed";
import {
  HRMS_COLLECTIONS,
  readStorageJson,
  subscribeStorageKey,
  writeStorageJson,
} from "@/lib/storage";

export function getHrmsSnapshot() {
  return readStorageJson(HRMS_COLLECTIONS.hrmsWorkspace, INITIAL_HRMS_DATA);
}

export function getHrmsServerSnapshot() {
  return INITIAL_HRMS_DATA;
}

export function subscribeHrms(onStoreChange) {
  return subscribeStorageKey(HRMS_COLLECTIONS.hrmsWorkspace, onStoreChange);
}

export function writeHrmsData(next) {
  writeStorageJson(HRMS_COLLECTIONS.hrmsWorkspace, next);
}

export function updateHrmsData(updater) {
  const current = getHrmsSnapshot();
  writeHrmsData(updater(current));
}

export function resetHrmsDemoData() {
  writeHrmsData(INITIAL_HRMS_DATA);
}

export function createHrmsId(prefix) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Haversine distance in meters between two GPS coordinates for geo-fencing checks.
 */
export function calculateGeoDistanceMeters(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusM = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusM * c);
}

const EXPENSE_POLICY_LIMITS = {
  Meals: 75,
  Lodging: 220,
  Travel: 650,
  "Internet & WFH": 100,
  "Client Hosting": 250,
};

/**
 * Runs automated expense policy checks (category cap + mandatory receipt above $25).
 */
export function evaluateExpensePolicy(category, amount, hasReceipt) {
  const limitUsd = EXPENSE_POLICY_LIMITS[category] ?? 250;
  const warnings = [];

  if (amount > limitUsd) {
    warnings.push(
      `Exceeds ${category} policy cap of $${limitUsd} (requires Finance escalation).`
    );
  }
  if (amount > 25 && !hasReceipt) {
    warnings.push("Receipt upload is mandatory for claims above $25.");
  }

  return {
    passed: warnings.length === 0,
    warnings,
    limitUsd,
  };
}

/**
 * Computes e-NPS = (% Promoters [9-10] - % Detractors [0-6]) rounded to integer.
 */
export function computeEnpsScore(scores) {
  if (scores.length === 0) {
    return { enps: 0, promotersPct: 0, passivesPct: 0, detractorsPct: 0 };
  }

  const promoters = scores.filter((s) => s >= 9).length;
  const passives = scores.filter((s) => s >= 7 && s <= 8).length;
  const detractors = scores.filter((s) => s <= 6).length;
  const total = scores.length;

  const promotersPct = Math.round((promoters / total) * 100);
  const passivesPct = Math.round((passives / total) * 100);
  const detractorsPct = Math.round((detractors / total) * 100);

  return {
    enps: promotersPct - detractorsPct,
    promotersPct,
    passivesPct,
    detractorsPct,
  };
}
