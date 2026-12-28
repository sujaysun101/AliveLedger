import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ShieldAlert,
  ShieldCheck,
  Users,
  KeyRound,
  CheckCircle2,
  XCircle,
  Lock,
  ArrowLeft,
} from "lucide-react";
import {
  getAdminConfigStatus,
  getSession,
  isAuthSecretConfigured,
  listUsersAuditSummary,
} from "@/lib/auth";
import { hasRole, ROLE_MATRIX } from "@/lib/rbac";

function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    admin: "border-amber-500/35 bg-amber-500/12 text-amber-300",
    member: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    viewer: "border-slate-600/60 bg-slate-800/80 text-slate-300",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
        styles[role] ?? styles.viewer
      }`}
    >
      {role}
    </span>
  );
}

export default async function AdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/sign-in?next=/app/admin");
  }

  // Strict server-side RBAC gate: non-admins never receive admin metadata or user lists.
  if (!hasRole(session.role, "admin")) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="rounded-2xl border border-red-500/30 bg-slate-900 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/15 border border-red-500/30 text-red-400">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-red-400">
                HTTP 403
              </p>
              <h2 className="text-xl font-bold text-white">Access Denied</h2>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            This page requires the <span className="font-semibold text-amber-300">admin</span>{" "}
            role. Your current session is signed in as{" "}
            <span className="font-mono text-xs text-slate-200">{session.email}</span> with role{" "}
            <RoleBadge role={session.role} />.
          </p>

          <p className="text-xs text-slate-500">
            RBAC is enforced server-side in both <code className="font-mono text-slate-400">/app/admin</code>{" "}
            and <code className="font-mono text-slate-400">GET /api/admin/overview</code>. No
            administrative configuration or account data has been loaded.
          </p>

          <div className="pt-2">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Runway Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const adminConfig = getAdminConfigStatus();
  const usersSummary = listUsersAuditSummary();
  const authSecretSet = isAuthSecretConfigured();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-white">Admin Console</h2>
            <RoleBadge role={session.role} />
          </div>
          <p className="text-sm text-slate-400 mt-0.5">
            Server-side RBAC matrix, environment-driven admin account status, and workspace audit summary.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300 self-start">
          <ShieldCheck className="h-3.5 w-3.5" />
          Guard: requireRole(&quot;admin&quot;)
        </span>
      </div>

      {/* Role counts KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Accounts", value: usersSummary.total, accent: "text-white" },
          { label: "Admins", value: usersSummary.byRole.admin, accent: "text-amber-300" },
          { label: "Members", value: usersSummary.byRole.member, accent: "text-emerald-300" },
          { label: "Viewers", value: usersSummary.byRole.viewer, accent: "text-slate-300" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-1"
          >
            <p className="text-xs text-slate-400">{kpi.label}</p>
            <p className={`text-2xl font-bold font-mono ${kpi.accent}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Admin account env config status (never prints secrets) */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-amber-400" />
          <h3 className="text-base font-semibold text-white">
            Admin Account Config Status
          </h3>
        </div>
        <p className="text-xs text-slate-400">
          Configured via environment variables (<code className="font-mono text-slate-300">ADMIN_EMAIL</code>,{" "}
          <code className="font-mono text-slate-300">ADMIN_PASSWORD</code>,{" "}
          <code className="font-mono text-slate-300">ADMIN_NAME</code>). Plaintext secrets are never stored in source control or displayed here.
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            { label: "ADMIN_EMAIL", ok: adminConfig.emailConfigured, detail: adminConfig.emailMasked ?? "Not set" },
            { label: "ADMIN_PASSWORD", ok: adminConfig.passwordConfigured && adminConfig.seedStatus !== "invalid_password", detail: adminConfig.passwordConfigured ? (adminConfig.seedStatus === "invalid_password" ? "Too short (<8 chars)" : "Configured (hidden)") : "Not set" },
            { label: "ADMIN_NAME", ok: adminConfig.nameConfigured, detail: adminConfig.adminName },
            { label: "AUTH_SECRET", ok: authSecretSet, detail: authSecretSet ? "Configured (hidden)" : "Using dev fallback" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-slate-400">{item.label}</span>
                {item.ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                )}
              </div>
              <p className="text-xs font-medium text-slate-200 truncate">{item.detail}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 pt-1">
          <Lock className="h-3.5 w-3.5 text-emerald-400" />
          <span>Seed status:</span>
          <span className="font-mono text-emerald-300">{adminConfig.seedStatus}</span>
          <span className="text-slate-600">·</span>
          <span>Session signing:</span>
          <span className="font-mono text-slate-200">HMAC-SHA256</span>
          <span className="text-slate-600">·</span>
          <span>Password hash:</span>
          <span className="font-mono text-slate-200">scrypt + 16-byte salt</span>
        </div>
      </div>

      {/* RBAC Role Matrix */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
        <div className="p-5 border-b border-slate-800">
          <h3 className="text-base font-semibold text-white">RBAC Role Matrix</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Hierarchy enforced by <code className="font-mono text-slate-300">hasRole()</code> and{" "}
            <code className="font-mono text-slate-300">requireRole()</code>: viewer (1) &lt; member (2) &lt; admin (3).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/70 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Rank</th>
                <th className="px-5 py-3 font-semibold">Description</th>
                <th className="px-5 py-3 font-semibold">Permissions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {ROLE_MATRIX.map((entry) => (
                <tr key={entry.role} className="align-top">
                  <td className="px-5 py-4 whitespace-nowrap">
                    <RoleBadge role={entry.role} />
                  </td>
                  <td className="px-5 py-4 font-mono text-slate-300">{entry.rank}</td>
                  <td className="px-5 py-4 text-slate-300 max-w-xs">{entry.description}</td>
                  <td className="px-5 py-4">
                    <ul className="space-y-1 text-slate-400 list-disc list-inside">
                      {entry.permissions.map((perm) => (
                        <li key={perm}>{perm}</li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit summary accounts list */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center gap-2">
          <Users className="h-4 w-4 text-emerald-400" />
          <div>
            <h3 className="text-base font-semibold text-white">Audit Summary — Active Accounts</h3>
            <p className="text-xs text-slate-400">
              Sanitized view of in-memory user records (password hashes excluded).
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/70 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Company</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">UID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {usersSummary.accounts.map((account) => (
                <tr key={account.uid}>
                  <td className="px-5 py-3 font-medium text-white">{account.name}</td>
                  <td className="px-5 py-3 text-slate-300 font-mono">{account.email}</td>
                  <td className="px-5 py-3 text-slate-400">
                    {account.company} · {account.stage}
                  </td>
                  <td className="px-5 py-3">
                    <RoleBadge role={account.role} />
                  </td>
                  <td className="px-5 py-3 font-mono text-slate-500">{account.uid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
