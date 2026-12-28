export type Role = "admin" | "member" | "viewer";

export const ROLES: readonly Role[] = ["viewer", "member", "admin"] as const;

export const ROLE_RANK: Record<Role, number> = {
  viewer: 1,
  member: 2,
  admin: 3,
};

export interface RoleMatrixEntry {
  role: Role;
  label: string;
  rank: number;
  description: string;
  permissions: readonly string[];
}

export const ROLE_MATRIX: readonly RoleMatrixEntry[] = [
  {
    role: "admin",
    label: "Admin",
    rank: 3,
    description: "Full workspace access including RBAC audit, admin overview API, and user role visibility.",
    permissions: [
      "View runway dashboard, scenarios, and ledger",
      "Create, edit, and reset workspace snapshots and scenarios",
      "Manage alerts and workspace settings",
      "Access /app/admin and GET /api/admin/overview",
      "Inspect env-driven admin config status and role audit summary",
    ],
  },
  {
    role: "member",
    label: "Member",
    rank: 2,
    description: "Standard founder/operator role for day-to-day runway modeling, scenarios, and cash ledger updates.",
    permissions: [
      "View runway dashboard, scenarios, and ledger",
      "Create, edit, and reset workspace snapshots and scenarios",
      "Manage alerts and workspace settings",
      "No access to /app/admin or GET /api/admin/overview (403 Forbidden)",
    ],
  },
  {
    role: "viewer",
    label: "Viewer",
    rank: 1,
    description: "Read-only observer role for investors, advisors, or legacy sessions without an explicit role claim.",
    permissions: [
      "View runway dashboard, scenarios, and ledger",
      "No administrative privileges",
      "No access to /app/admin or GET /api/admin/overview (403 Forbidden)",
    ],
  },
] as const;

export function isRole(value: unknown): value is Role {
  return value === "admin" || value === "member" || value === "viewer";
}

/**
 * Normalizes an untrusted or legacy role claim using least privilege (`viewer`).
 */
export function normalizeRole(value: unknown): Role {
  return isRole(value) ? value : "viewer";
}

/**
 * Checks whether `userRole` satisfies `minimumRole` in the RBAC hierarchy:
 * viewer (1) < member (2) < admin (3).
 */
export function hasRole(
  userRole: Role | string | null | undefined,
  minimumRole: Role
): boolean {
  if (!isRole(userRole)) return false;
  return ROLE_RANK[userRole] >= ROLE_RANK[minimumRole];
}

export type RoleCheckResult<TUser extends { role: Role }> =
  | { ok: true; status: 200; user: TUser }
  | { ok: false; status: 401 | 403; error: string; response: Response };

/**
 * Pure server-side role guard evaluator.
 * Returns 401 when unauthenticated, 403 when role rank is insufficient, or 200 with the user.
 */
export function checkRole<TUser extends { role: Role }>(
  user: TUser | null | undefined,
  minimumRole: Role
): RoleCheckResult<TUser> {
  if (!user) {
    const error = "Authentication required.";
    return {
      ok: false,
      status: 401,
      error,
      response: Response.json({ error }, { status: 401 }),
    };
  }

  if (!hasRole(user.role, minimumRole)) {
    const error = `Forbidden: requires ${minimumRole} role.`;
    return {
      ok: false,
      status: 403,
      error,
      response: Response.json(
        { error, requiredRole: minimumRole, currentRole: user.role },
        { status: 403 }
      ),
    };
  }

  return { ok: true, status: 200, user };
}

/**
 * Server-side async RBAC guard for API route handlers and Server Components.
 * Pass a custom `sessionResolver` in unit tests; in Next.js routes it resolves
 * the active signed session cookie via `getSession()`.
 */
export async function requireRole<TUser extends { role: Role } = {
  uid: string;
  email: string;
  name: string;
  company: string;
  stage: string;
  role: Role;
}>(
  minimumRole: Role,
  sessionResolver?: () => Promise<TUser | null>
): Promise<RoleCheckResult<TUser>> {
  const resolver =
    sessionResolver ??
    (async () => {
      const { getSession } = await import("./auth");
      return (await getSession()) as unknown as TUser | null;
    });

  const user = await resolver();
  return checkRole(user, minimumRole);
}
