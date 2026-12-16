import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthSecret } from "@/lib/otpToken";
import User from "@/models/User";

export const SESSION_COOKIE_NAME = "hrms_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function resolveRoleForEmail(email) {
  const normalized = String(email ?? "").trim().toLowerCase();
  const rawAdmins = process.env.NEXT_PUBLIC_ADMIN_EMAILS || "admin@hrms.com";
  const adminSet = new Set(
    rawAdmins
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
  return adminSet.has(normalized) ? "admin" : "employee";
}

export function signSessionToken(userDoc) {
  const payload = {
    userId: String(userDoc._id),
    email: userDoc.email,
    role: userDoc.role,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes(".")) {
    return null;
  }
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) {
    return null;
  }

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed?.userId || Date.now() > Number(parsed.expiresAt)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setSessionCookie(response, userDoc) {
  const token = signSessionToken(userDoc);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function clearSessionCookie(response) {
  response.cookies.delete(SESSION_COOKIE_NAME);
}

export function sanitizeUser(userDoc) {
  if (!userDoc) return null;
  const obj = typeof userDoc.toObject === "function" ? userDoc.toObject() : userDoc;
  return {
    id: String(obj._id),
    accountId: String(obj._id),
    fullName: obj.fullName || "",
    email: obj.email || "",
    role: obj.role === "admin" ? "admin" : "employee",
    status: obj.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
    accountStatus: obj.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
    emailVerified: Boolean(obj.emailVerified),
    employeeId: obj.employeeId || "",
    dob: obj.dob || "",
    address: obj.address || "",
    phone: obj.phone ?? { countryCode: "+91", number: "" },
    emergencyContact: obj.emergencyContact ?? { countryCode: "+91", number: "" },
    dependents: Array.isArray(obj.dependents) ? obj.dependents : [],
    bankDetails: obj.bankDetails ?? {
      bankName: "",
      accountHolderName: "",
      accountNumber: "",
      ifscCode: "",
    },
    department: obj.department || "Engineering",
    jobTitle: obj.jobTitle || "Employee",
    location: obj.location || "Telangana",
    employmentType: obj.employmentType || "Full-time",
    workMode: obj.workMode || "Hybrid",
    startDate: obj.startDate || "",
    annualSalary: Number(obj.annualSalary) || 0,
    notes: obj.notes || "",
    createdAt: obj.createdAt,
  };
}

export async function getSessionUser(request) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const parsed = verifySessionToken(token);
  if (!parsed) {
    return null;
  }

  await connectToDatabase();
  const user = await User.findById(parsed.userId);
  if (!user || user.status === "INACTIVE") {
    return null;
  }
  return user;
}

export async function requireAuth(request) {
  const user = await getSessionUser(request);
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { ok: false, error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function requireAdmin(request) {
  const auth = await requireAuth(request);
  if (auth.errorResponse) {
    return auth;
  }
  if (auth.user.role !== "admin") {
    return {
      errorResponse: NextResponse.json(
        { ok: false, error: "Forbidden: Admin privileges required." },
        { status: 403 }
      ),
    };
  }
  return { user: auth.user };
}
