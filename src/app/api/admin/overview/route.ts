import { NextResponse } from "next/server";
import {
  getAdminConfigStatus,
  isAuthSecretConfigured,
  listUsersAuditSummary,
} from "@/lib/auth";
import { ROLE_MATRIX, requireRole } from "@/lib/rbac";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return auth.response;
  }

  const adminConfig = getAdminConfigStatus();
  const users = listUsersAuditSummary();

  return NextResponse.json({
    actor: {
      uid: auth.user.uid,
      email: auth.user.email,
      name: auth.user.name,
      role: auth.user.role,
    },
    timestamp: new Date().toISOString(),
    roleMatrix: ROLE_MATRIX,
    adminConfig,
    users,
    auditSummary: {
      rbacEnforced: true,
      sessionAlgorithm: "HMAC-SHA256",
      passwordHashing: "scrypt + 16-byte random salt",
      proxyProtection: "/app/:path*",
      authSecretConfigured: isAuthSecretConfigured(),
    },
  });
}
