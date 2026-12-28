import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

/**
 * Transpiles and loads a TypeScript module from src/lib using the repo's
 * installed TypeScript compiler, allowing optional module stubs (e.g. next/headers).
 */
function loadTsModule(relPath, extraModules = {}) {
  const fullPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: fullPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  const customRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(extraModules, specifier)) {
      return extraModules[specifier];
    }
    return require(specifier);
  };

  const wrapped = vm.runInThisContext(
    `(function (exports, require, module, __filename, __dirname) { ${outputText}\n})`,
    { filename: fullPath }
  );
  wrapped(mod.exports, customRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

const rbac = loadTsModule("src/lib/rbac.ts");
const auth = loadTsModule("src/lib/auth.ts", {
  "next/headers": {
    cookies: async () => ({ get: () => undefined }),
  },
  "./rbac": rbac,
});

function resetAuthEnvAndStore() {
  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_NAME;
  delete process.env.AUTH_SECRET;
  delete globalThis.__aliveledgerUsers;
  delete globalThis.__aliveledgerAdminSeededEmail;
}

test("RBAC hierarchy: viewer < member < admin", () => {
  assert.equal(rbac.isRole("admin"), true);
  assert.equal(rbac.isRole("member"), true);
  assert.equal(rbac.isRole("viewer"), true);
  assert.equal(rbac.isRole("superadmin"), false);
  assert.equal(rbac.isRole(undefined), false);

  assert.equal(rbac.normalizeRole("admin"), "admin");
  assert.equal(rbac.normalizeRole("member"), "member");
  assert.equal(rbac.normalizeRole("unknown"), "viewer");
  assert.equal(rbac.normalizeRole(null), "viewer");

  assert.ok(rbac.ROLE_RANK.viewer < rbac.ROLE_RANK.member);
  assert.ok(rbac.ROLE_RANK.member < rbac.ROLE_RANK.admin);

  assert.equal(rbac.hasRole("admin", "admin"), true);
  assert.equal(rbac.hasRole("admin", "member"), true);
  assert.equal(rbac.hasRole("admin", "viewer"), true);

  assert.equal(rbac.hasRole("member", "admin"), false);
  assert.equal(rbac.hasRole("member", "member"), true);
  assert.equal(rbac.hasRole("member", "viewer"), true);

  assert.equal(rbac.hasRole("viewer", "admin"), false);
  assert.equal(rbac.hasRole("viewer", "member"), false);
  assert.equal(rbac.hasRole("viewer", "viewer"), true);

  assert.equal(rbac.hasRole("invalid", "viewer"), false);
  assert.equal(rbac.hasRole(null, "viewer"), false);
});

test("requireRole returns 401 when unauthenticated, 403 for insufficient role, 200 when authorized", async () => {
  const unauth = await rbac.requireRole("admin", async () => null);
  assert.equal(unauth.ok, false);
  assert.equal(unauth.status, 401);
  assert.equal(unauth.response.status, 401);

  const memberUser = {
    uid: "usr_member",
    email: "m@example.com",
    name: "Member",
    company: "Co",
    stage: "Seed",
    role: "member",
  };
  const viewerUser = { ...memberUser, uid: "usr_viewer", role: "viewer" };
  const adminUser = { ...memberUser, uid: "usr_admin", role: "admin" };

  const memberDenied = await rbac.requireRole("admin", async () => memberUser);
  assert.equal(memberDenied.ok, false);
  assert.equal(memberDenied.status, 403);
  assert.equal(memberDenied.response.status, 403);
  const memberBody = await memberDenied.response.json();
  assert.equal(memberBody.requiredRole, "admin");
  assert.equal(memberBody.currentRole, "member");

  const viewerDeniedMember = await rbac.requireRole("member", async () => viewerUser);
  assert.equal(viewerDeniedMember.ok, false);
  assert.equal(viewerDeniedMember.status, 403);

  const viewerDeniedAdmin = await rbac.requireRole("admin", async () => viewerUser);
  assert.equal(viewerDeniedAdmin.ok, false);
  assert.equal(viewerDeniedAdmin.status, 403);

  const memberAllowed = await rbac.requireRole("member", async () => memberUser);
  assert.equal(memberAllowed.ok, true);
  assert.equal(memberAllowed.status, 200);
  assert.equal(memberAllowed.user.role, "member");

  const adminAllowed = await rbac.requireRole("admin", async () => adminUser);
  assert.equal(adminAllowed.ok, true);
  assert.equal(adminAllowed.status, 200);
  assert.equal(adminAllowed.user.role, "admin");
});

test("signed session token preserves role and tampering invalidates token", () => {
  resetAuthEnvAndStore();
  process.env.AUTH_SECRET = "test-secret-key-at-least-16-chars";

  for (const role of ["admin", "member", "viewer"]) {
    const user = {
      uid: `usr_${role}`,
      email: `${role}@aliveledger.dev`,
      name: `Test ${role}`,
      company: "TestCo",
      stage: "Seed",
      role,
    };
    const token = auth.createSessionToken(user);
    const verified = auth.verifySessionToken(token);
    assert.ok(verified);
    assert.equal(verified.role, role);
    assert.equal(verified.uid, user.uid);
  }

  // Tamper payload to escalate member -> admin without re-signing
  const memberToken = auth.createSessionToken({
    uid: "usr_tamper",
    email: "member@aliveledger.dev",
    name: "Regular Member",
    company: "TestCo",
    stage: "Seed",
    role: "member",
  });
  const [encodedPayload, sig] = memberToken.split(".");
  const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
  payload.role = "admin";
  const escalatedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  assert.equal(auth.verifySessionToken(`${escalatedPayload}.${sig}`), null);

  // Tamper signature
  const flippedChar = sig[0] === "a" ? "b" : "a";
  const tamperedSig = `${flippedChar}${sig.slice(1)}`;
  assert.equal(auth.verifySessionToken(`${encodedPayload}.${tamperedSig}`), null);

  // Malformed tokens
  assert.equal(auth.verifySessionToken(""), null);
  assert.equal(auth.verifySessionToken("not-a-valid-token"), null);
});

test("env-driven admin seeding is idempotent, secret-safe, and keeps demo/signup as member", () => {
  resetAuthEnvAndStore();

  // Missing env vars
  const missingStatus = auth.getAdminConfigStatus();
  assert.equal(missingStatus.configured, false);
  assert.equal(missingStatus.seedStatus, "missing_env");

  // Demo user is always non-admin member
  const demo = auth.getDemoUser();
  assert.equal(demo.role, "member");
  const demoStored = auth.findUserByEmail(demo.email);
  assert.equal(demoStored.role, "member");

  // New user registration always gets non-admin member
  const created = auth.createUser({
    name: "New Founder",
    email: "newfounder@example.com",
    password: "secure-password-123",
  });
  assert.equal(created.ok, true);
  assert.equal(created.user.role, "member");

  // Short admin password is rejected safely
  process.env.ADMIN_EMAIL = "ops@example.com";
  process.env.ADMIN_PASSWORD = "short";
  const invalidStatus = auth.getAdminConfigStatus();
  assert.equal(invalidStatus.configured, false);
  assert.equal(invalidStatus.seedStatus, "invalid_password");
  assert.equal(auth.findUserByEmail("ops@example.com"), undefined);

  // Valid admin env seeds idempotently with admin role and never exposes password
  const testAdminPass = "strong-test-password-99";
  process.env.ADMIN_PASSWORD = testAdminPass;
  process.env.ADMIN_NAME = "Ops Lead";
  const seededStatus = auth.getAdminConfigStatus();
  assert.equal(seededStatus.configured, true);
  assert.equal(seededStatus.seedStatus, "seeded");
  assert.equal(seededStatus.adminName, "Ops Lead");
  assert.equal(JSON.stringify(seededStatus).includes(testAdminPass), false);

  // Calling again does not duplicate the admin account
  auth.getAdminConfigStatus();
  const audit = auth.listUsersAuditSummary();
  assert.equal(audit.byRole.admin, 1);
  assert.equal(audit.byRole.member, 2); // demo + newfounder
  assert.equal(JSON.stringify(audit).includes("passwordHash"), false);

  const adminRecord = auth.findUserByEmail("ops@example.com");
  assert.ok(adminRecord);
  assert.equal(adminRecord.role, "admin");
  assert.equal(auth.verifyPassword(testAdminPass, adminRecord.passwordHash), true);
  assert.equal(auth.verifyPassword("wrong-password", adminRecord.passwordHash), false);
});
