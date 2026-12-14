import {
  HRMS_COLLECTIONS,
  readStorageJson,
  removeStorageKey,
  subscribeStorageKey,
  writeStorageJson,
} from "@/lib/storage";

// undefined represents the pre-hydration server snapshot so guarded views can wait for client storage.
const SERVER_SESSION_SNAPSHOT = undefined;

/**
 * Hashes a password with SHA-256 via Web Crypto (with a deterministic fallback).
 */
export async function hashPassword(password) {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  let hash = 2166136261;
  for (let i = 0; i < password.length; i += 1) {
    hash ^= password.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv_${(hash >>> 0).toString(16)}`;
}

export function resolveRoleForEmail(email) {
  const normalized = String(email ?? "").trim().toLowerCase();
  const rawAdmins =
    process.env.NEXT_PUBLIC_ADMIN_EMAILS || "admin@hrms.com";
  const adminSet = new Set(
    rawAdmins
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
  return adminSet.has(normalized) ? "admin" : "employee";
}

export async function ensureDemoAccounts() {
  if (typeof window === "undefined") {
    return;
  }
  const existing = loadAccounts();
  const hasAdmin = existing.some(
    (acc) => acc.email.trim().toLowerCase() === "admin@hrms.com"
  );
  const hasEmployee = existing.some(
    (acc) => acc.email.trim().toLowerCase() === "employee@hrms.com"
  );
  if (hasAdmin && hasEmployee) {
    return;
  }

  const now = new Date().toISOString();
  const next = [...existing];

  if (!hasAdmin) {
    next.push({
      id: "demo-admin-1",
      employeeId: "EMP-001",
      fullName: "Arjun Mehta",
      email: "admin@hrms.com",
      dob: "1990-04-15",
      address: "HQ Tech Park, Bengaluru",
      emergencyContactCountryCode: "+91",
      emergencyContactNumber: "9876543210",
      department: "Human Resources",
      jobTitle: "HR Administrator",
      role: "admin",
      accountStatus: "ACTIVE",
      dependencies: [],
      bankDetails: { bankName: "", accountHolderName: "", accountNumber: "", ifscOrRoutingCode: "" },
      passwordHash: await hashPassword("Admin@1234"),
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  if (!hasEmployee) {
    next.push({
      id: "demo-emp-1",
      employeeId: "EMP-002",
      fullName: "Priya Nair",
      email: "employee@hrms.com",
      dob: "1995-08-22",
      address: "Indiranagar, Bengaluru",
      emergencyContactCountryCode: "+91",
      emergencyContactNumber: "9876501234",
      department: "Engineering",
      jobTitle: "Software Engineer",
      role: "employee",
      accountStatus: "ACTIVE",
      dependencies: [],
      bankDetails: { bankName: "", accountHolderName: "", accountNumber: "", ifscOrRoutingCode: "" },
      passwordHash: await hashPassword("Employee@1234"),
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  saveAccounts(next);
}

export function loadAccounts() {
  const accounts = readStorageJson(HRMS_COLLECTIONS.authAccounts, []);
  return Array.isArray(accounts) ? accounts : [];
}

export function saveAccounts(accounts) {
  writeStorageJson(HRMS_COLLECTIONS.authAccounts, accounts);
}

export function findAccountByEmail(email) {
  const normalized = email.trim().toLowerCase();
  return loadAccounts().find(
    (account) => account.email.trim().toLowerCase() === normalized
  );
}

export function getSessionSnapshot() {
  if (typeof window === "undefined") {
    return SERVER_SESSION_SNAPSHOT;
  }
  const session = readStorageJson(HRMS_COLLECTIONS.authSession, null);
  return session && typeof session === "object" ? session : null;
}

export function getSessionServerSnapshot() {
  return SERVER_SESSION_SNAPSHOT;
}

export function subscribeSession(onStoreChange) {
  return subscribeStorageKey(HRMS_COLLECTIONS.authSession, onStoreChange);
}

export function createSessionFromAccount(account) {
  return {
    accountId: account.id,
    employeeId: account.employeeId,
    fullName: account.fullName,
    email: account.email,
    department: account.department,
    jobTitle: account.jobTitle,
    role: account.role === "admin" || account.role === "Admin" ? "admin" : "employee",
    accountStatus: account.accountStatus ?? "ACTIVE",
    emailVerified: account.emailVerified ?? true,
    dependencies: Array.isArray(account.dependencies) ? account.dependencies : [],
    signedInAt: new Date().toISOString(),
  };
}

export function writeSession(session) {
  writeStorageJson(HRMS_COLLECTIONS.authSession, session);
}

export function clearSession() {
  removeStorageKey(HRMS_COLLECTIONS.authSession);
}
