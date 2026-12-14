import crypto from "node:crypto";

const OTP_TTL_MS = 10 * 60 * 1000;
const VERIFIED_TTL_MS = 15 * 60 * 1000;

export function getAuthSecret() {
  return process.env.OTP_SECRET || "dev-hrms-otp-secret-change-me";
}

function signPayload(encodedPayload) {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");
}

function verifySignedToken(token) {
  if (!token || !token.includes(".")) {
    return { valid: false, error: "Invalid or missing security token." };
  }

  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) {
    return { valid: false, error: "Malformed security token." };
  }

  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return { valid: false, error: "Invalid token signature." };
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, error: "Corrupted token payload." };
  }
}

export function generateNumericOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

export function createOtpChallengeToken(email, purpose, otp) {
  const payload = {
    email: email.trim().toLowerCase(),
    purpose,
    otp,
    expiresAt: Date.now() + OTP_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifyOtpChallengeToken(token, email, purpose, otp) {
  const check = verifySignedToken(token);
  if (!check.valid) {
    return { valid: false, error: check.error };
  }
  const parsed = check.payload;

  if (Date.now() > Number(parsed.expiresAt)) {
    return { valid: false, error: "OTP has expired. Please request a new code." };
  }

  if (parsed.email !== email.trim().toLowerCase()) {
    return { valid: false, error: "OTP does not match this email address." };
  }

  if (purpose && parsed.purpose !== purpose) {
    return { valid: false, error: "OTP purpose mismatch." };
  }

  if (parsed.otp !== otp.trim()) {
    return { valid: false, error: "Incorrect OTP code. Please try again." };
  }

  return { valid: true };
}

export function createVerifiedEmailToken(email, purpose) {
  const payload = {
    email: email.trim().toLowerCase(),
    purpose,
    verified: true,
    expiresAt: Date.now() + VERIFIED_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${signPayload(encoded)}`;
}

export function verifyVerifiedEmailToken(token, email, purpose) {
  const check = verifySignedToken(token);
  if (!check.valid) {
    return { valid: false, error: "Email OTP verification is required." };
  }
  const parsed = check.payload;
  if (Date.now() > Number(parsed.expiresAt)) {
    return { valid: false, error: "OTP verification expired. Please verify your email again." };
  }
  if (!parsed.verified || parsed.email !== email.trim().toLowerCase()) {
    return { valid: false, error: "Verified email does not match this request." };
  }
  if (purpose && parsed.purpose !== purpose) {
    return { valid: false, error: "OTP verification purpose mismatch." };
  }
  return { valid: true };
}
