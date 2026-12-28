"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  GitCompareArrows,
  BookOpen,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Shield,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { WorkspaceUserProvider } from "./WorkspaceContext";
import type { SessionUser } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/app", label: "Runway Dashboard", icon: Activity, adminOnly: false },
  { href: "/app/scenarios", label: "Scenario Lab", icon: GitCompareArrows, adminOnly: false },
  { href: "/app/ledger", label: "Cash Ledger", icon: BookOpen, adminOnly: false },
  { href: "/app/settings", label: "Alerts & Workspace", icon: Settings, adminOnly: false },
  { href: "/app/admin", label: "Admin Console", icon: Shield, adminOnly: true },
];

const ROLE_BADGE_STYLES: Record<string, string> = {
  admin: "border-amber-500/35 bg-amber-500/12 text-amber-300",
  member: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  viewer: "border-slate-600/60 bg-slate-800/80 text-slate-300",
};

export function WorkspaceShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/sign-in");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || user.role === "admin");

  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-950 border-r border-slate-800/90">
      <div>
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3 py-4">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Workspace
          </p>
          <nav className="space-y-1">
            {visibleNavItems.map(({ href, label, icon: Icon }) => {
              const active = href === "/app" ? pathname === "/app" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25"
                      : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-slate-800/80 p-3 space-y-3">
        <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Deterministic Math
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            Runway projections run locally with validated formulas. Not financial advice.
          </p>
        </div>

        <div className="flex items-center gap-2.5 px-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-emerald-300 ring-1 ring-slate-700">
            {initials || "AL"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xs font-medium text-slate-200">{user.name}</p>
              <span
                className={`shrink-0 rounded-full border px-1.5 py-0 text-[9px] font-semibold uppercase tracking-wide ${
                  ROLE_BADGE_STYLES[user.role] ?? ROLE_BADGE_STYLES.viewer
                }`}
              >
                {user.role}
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-500">{user.company}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign out"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-red-300 transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const activeNav = NAV_ITEMS.find((n) =>
    n.href === "/app" ? pathname === "/app" : pathname.startsWith(n.href)
  );

  return (
    <WorkspaceUserProvider user={user}>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile sidebar drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative w-64 max-w-[80vw] h-full z-10">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main content area */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 h-16 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold text-white">
                  {activeNav?.label ?? "Workspace"}
                </h1>
                <p className="truncate text-[11px] text-slate-400">
                  {user.company} · {user.stage}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Local Persistence
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{signingOut ? "Signing out..." : "Sign out"}</span>
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </WorkspaceUserProvider>
  );
}
