"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Sparkles, ShieldCheck, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/app";
  const autoDemo = searchParams.get("demo") === "1";

  const [email, setEmail] = useState(autoDemo ? "founder@aliveledger.dev" : "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to sign in.");
        return;
      }
      router.push(nextPath.startsWith("/app") ? nextPath : "/app");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError("");
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to start demo session.");
        return;
      }
      router.push(nextPath.startsWith("/app") ? nextPath : "/app");
      router.refresh();
    } catch {
      setError("Network error starting demo session.");
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between px-4 py-8">
      <div className="mx-auto w-full max-w-md flex items-center justify-between">
        <Link href="/" className="hover:opacity-90 transition-opacity">
          <BrandLogo />
        </Link>
        <Link href="/" className="text-xs text-slate-400 hover:text-white transition-colors">
          Back to home
        </Link>
      </div>

      <div className="mx-auto w-full max-w-md my-8">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">Sign in to AliveLedger</h1>
            <p className="text-sm text-slate-400">
              Access your runway dashboard, scenarios, and cash ledger.
            </p>
          </div>

          <Button
            type="button"
            onClick={handleDemoLogin}
            disabled={demoLoading || loading}
            className="w-full h-11 bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold gap-2"
          >
            {demoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {demoLoading ? "Launching demo workspace..." : "Continue with Demo Account"}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-slate-900 px-2.5 text-slate-500">or sign in with email</span>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-slate-300">
                Work email
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                placeholder="founder@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-600 focus-visible:ring-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-slate-300">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-600 focus-visible:ring-emerald-500"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || demoLoading}
              variant="outline"
              className="w-full h-10 border-slate-700 bg-slate-800/80 text-white hover:bg-slate-800 gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight className="h-3.5 w-3.5" />}
            </Button>
          </form>

          <p className="text-center text-xs text-slate-400">
            New to AliveLedger?{" "}
            <Link href="/sign-up" className="font-medium text-emerald-400 hover:text-emerald-300">
              Create an account
            </Link>
          </p>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 text-center">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500/80 shrink-0" />
          <span>
            HMAC-signed HttpOnly session · Demo Account signs in as{" "}
            <span className="text-emerald-400 font-medium">member</span> (founder@aliveledger.dev / demo1234)
          </span>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-600">
        Deterministic calculations, not financial advice.
      </p>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <SignInForm />
    </Suspense>
  );
}
