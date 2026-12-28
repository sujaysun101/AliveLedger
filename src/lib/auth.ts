import crypto from "crypto";
import { cookies } from "next/headers";
import { isRole, normalizeRole, type Role } from "./rbac";

export const SESSION_COOKIE_NAME = "aliveledger_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionUser {
  uid: string;
  email: string;
  name: string;
  company: string;
  stage: string;
  role: Role;
}

interface StoredUser extends SessionUser {
  passwordHash: string; // `${salt}:${hexHash}`
}

interface SessionPayload extends SessionUser {
  iat: number;
  exp: number;
}

export interface AdminConfigStatus {
  configured: boolean;
  emailConfigured: boolean;
  passwordConfigured: boolean;
  nameConfigured: boolean;
  emailMasked: string | null;
  adminName: string;
  seedStatus: "seeded" | "missing_env" | "invalid_password";
}

export interface UsersAuditSummary {
  total: number;
  byRole: Record<Role, number>;
  accounts: SessionUser[];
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

export function isAuthSecretConfigured(): boolean {
  const envSecret = process.env.AUTH_SECRET?.trim();
  return Boolean(envSecret && envSecret.length >= 16);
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
    role: normalizeRole(user.role),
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
      role: isRole(parsed.role) ? parsed.role : "viewer",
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
const ENV_ADMIN_USER_ID = "usr_env_admin";

const globalForAuth = globalThis as unknown as {
  __aliveledgerUsers?: Map<string, StoredUser>;
  __aliveledgerAdminSeededEmail?: string | null;
};

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 1);
  return `${prefix}***@${domain}`;
}

function readAdminEnv() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
  const password = process.env.ADMIN_PASSWORD || "";
  const rawName = process.env.ADMIN_NAME?.trim() || "";
  const name = rawName || "Workspace Admin";
  return {
    email,
    password,
    name,
    emailConfigured: email.length > 0,
    passwordConfigured: password.length > 0,
    nameConfigured: rawName.length > 0,
  };
}

function ensureAdminSeeded(store: Map<string, StoredUser>): AdminConfigStatus {
  const env = readAdminEnv();

  if (!env.emailConfigured || !env.passwordConfigured) {
    return {
      configured: false,
      emailConfigured: env.emailConfigured,
      passwordConfigured: env.passwordConfigured,
      nameConfigured: env.nameConfigured,
      emailMasked: env.emailConfigured ? maskEmail(env.email) : null,
      adminName: env.name,
      seedStatus: "missing_env",
    };
  }

  if (env.password.length < 8) {
    return {
      configured: false,
      emailConfigured: true,
      passwordConfigured: true,
      nameConfigured: env.nameConfigured,
      emailMasked: maskEmail(env.email),
      adminName: env.name,
      seedStatus: "invalid_password",
    };
  }

  const existing = store.get(env.email);
  if (!existing) {
    store.set(env.email, {
      uid: ENV_ADMIN_USER_ID,
      email: env.email,
      name: env.name,
      company: "AliveLedger Admin",
      stage: "Seed",
      role: "admin",
      passwordHash: hashPassword(env.password),
    });
    globalForAuth.__aliveledgerAdminSeededEmail = env.email;
  } else if (existing.role !== "admin" || existing.name !== env.name) {
    store.set(env.email, {
      ...existing,
      name: env.name,
      role: "admin",
    });
    globalForAuth.__aliveledgerAdminSeededEmail = env.email;
  }

  return {
    configured: true,
    emailConfigured: true,
    passwordConfigured: true,
    nameConfigured: env.nameConfigured,
    emailMasked: maskEmail(env.email),
    adminName: env.name,
    seedStatus: "seeded",
  };
}

function getUserStore(): Map<string, StoredUser> {
  if (!globalForAuth.__aliveledgerUsers) {
    const map = new Map<string, StoredUser>();
    map.set(DEMO_EMAIL, {
      uid: DEMO_USER_ID,
      email: DEMO_EMAIL,
      name: "Alex Rivera",
      company: "Acme Labs",
      stage: "Seed",
      role: "member",
      passwordHash: hashPassword("demo1234"),
    });
    globalForAuth.__aliveledgerUsers = map;
  }
  ensureAdminSeeded(globalForAuth.__aliveledgerUsers);
  return globalForAuth.__aliveledgerUsers;
}

export function getAdminConfigStatus(): AdminConfigStatus {
  const store = getUserStore();
  return ensureAdminSeeded(store);
}

export function listUsersAuditSummary(): UsersAuditSummary {
  const store = getUserStore();
  const byRole: Record<Role, number> = { admin: 0, member: 0, viewer: 0 };
  const accounts: SessionUser[] = [];

  for (const stored of store.values()) {
    const role = normalizeRole(stored.role);
    byRole[role] += 1;
    accounts.push({
      uid: stored.uid,
      email: stored.email,
      name: stored.name,
      company: stored.company,
      stage: stored.stage,
      role,
    });
  }

  return {
    total: accounts.length,
    byRole,
    accounts,
  };
}

export function getDemoUser(): SessionUser {
  return {
    uid: DEMO_USER_ID,
    email: DEMO_EMAIL,
    name: "Alex Rivera",
    company: "Acme Labs",
    stage: "Seed",
    role: "member",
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
  // Public registrations always receive the standard non-admin `member` role.
  const stored: StoredUser = {
    uid,
    email: normalized,
    name: input.name.trim(),
    company: input.company?.trim() || "My Startup",
    stage: input.stage?.trim() || "Seed",
    role: "member",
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
      role: stored.role,
    },
  };
}
