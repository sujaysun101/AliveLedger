import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "aliveledger_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionUser {
  uid: string;
  email: string;
  name: string;
  company: string;
  stage: string;
}

interface StoredUser extends SessionUser {
  passwordHash: string; // `${salt}:${hexHash}`
}

interface SessionPayload extends SessionUser {
  iat: number;
  exp: number;
}

function getSecret(): string {
  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) return envSecret;
  // Deterministic fallback for local development and preview builds where AUTH_SECRET
  // is not configured. Never expose this value to the client.
  return crypto
    .createHash("sha256")
    .update("aliveledger-dev-session-key-change-in-production")
    .digest("hex");
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function base64urlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64urlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function sign(data: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
}

export function createSessionToken(user: SessionUser): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    uid: user.uid,
    email: user.email,
    name: user.name,
    company: user.company,
    stage: user.stage,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encoded = base64urlEncode(JSON.stringify(payload));
  const sig = sign(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const providedSig = token.slice(dot + 1);
  if (!providedSig) return null;

  const expectedSig = sign(encoded);
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(base64urlDecode(encoded)) as Partial<SessionPayload>;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.exp || typeof parsed.exp !== "number" || parsed.exp <= now) return null;
    if (!parsed.uid || !parsed.email || !parsed.name) return null;
    return {
      uid: parsed.uid,
      email: parsed.email,
      name: parsed.name,
      company: parsed.company || "My Startup",
      stage: parsed.stage || "Seed",
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  };
}

// --- Demo / in-memory user store ---
// On serverless deployments without an external database, registered users persist
// for the lifetime of the warm runtime while signed session cookies remain valid.
// Swap these helpers for Postgres / backend/ Kotlin API queries in production.

const DEMO_EMAIL = "founder@aliveledger.dev";
const DEMO_USER_ID = "usr_demo_founder";

const globalForAuth = globalThis as unknown as {
  __aliveledgerUsers?: Map<string, StoredUser>;
};

function getUserStore(): Map<string, StoredUser> {
  if (!globalForAuth.__aliveledgerUsers) {
    const map = new Map<string, StoredUser>();
    map.set(DEMO_EMAIL, {
      uid: DEMO_USER_ID,
      email: DEMO_EMAIL,
      name: "Alex Rivera",
      company: "Acme Labs",
      stage: "Seed",
      passwordHash: hashPassword("demo1234"),
    });
    globalForAuth.__aliveledgerUsers = map;
  }
  return globalForAuth.__aliveledgerUsers;
}

export function getDemoUser(): SessionUser {
  return {
    uid: DEMO_USER_ID,
    email: DEMO_EMAIL,
    name: "Alex Rivera",
    company: "Acme Labs",
    stage: "Seed",
  };
}

export function findUserByEmail(email: string): StoredUser | undefined {
  return getUserStore().get(email.trim().toLowerCase());
}

export function createUser(input: {
  name: string;
  email: string;
  password: string;
  company?: string;
  stage?: string;
}): { ok: true; user: SessionUser } | { ok: false; error: string } {
  const normalized = input.email.trim().toLowerCase();
  const store = getUserStore();
  if (store.has(normalized)) {
    return { ok: false, error: "An account with this email already exists." };
  }
  const uid = `usr_${crypto.randomBytes(8).toString("hex")}`;
  const stored: StoredUser = {
    uid,
    email: normalized,
    name: input.name.trim(),
    company: input.company?.trim() || "My Startup",
    stage: input.stage?.trim() || "Seed",
    passwordHash: hashPassword(input.password),
  };
  store.set(normalized, stored);
  return {
    ok: true,
    user: {
      uid: stored.uid,
      email: stored.email,
      name: stored.name,
      company: stored.company,
      stage: stored.stage,
    },
  };
}
