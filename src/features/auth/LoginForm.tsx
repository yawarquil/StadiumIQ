"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, LogIn } from "lucide-react";
import { formatMessage } from "@/lib/i18n";
import { useI18n } from "@/features/i18n/LocaleProvider";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";

const DEMO_ACCOUNTS = [
  { email: "ops@stadiumiq.demo", password: "WorldCup2026!", labelKey: "staffDemo" as const },
  {
    email: "volunteer@stadiumiq.demo",
    password: "GateC2026!",
    labelKey: "volunteerDemo" as const,
  },
];

/**
 * Staff/volunteer sign-in. The demo credentials are shown on purpose
 * (documented in SECURITY.md) — clicking a card fills the form so the
 * evaluator path is one click + submit.
 */
export function LoginForm({ from }: { readonly from: string | null }) {
  const { dict } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (response.status === 429) {
        setError(dict.auth.rateLimited);
        return;
      }
      if (!response.ok) {
        setError(dict.auth.invalidCredentials);
        return;
      }
      const body = (await response.json()) as { role: "staff" | "volunteer" };
      const fallback = body.role === "staff" ? "/ops" : "/volunteer";
      router.push(from ?? fallback);
      router.refresh();
    } catch {
      setError(dict.errors.genericBody);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-16"
    >
      <div className="flex items-center justify-between">
        <Link href="/" className="text-lg font-black tracking-tight text-ink">
          {dict.common.appName}
        </Link>
        <LocaleSwitcher />
      </div>

      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-black tracking-tight text-ink">{dict.auth.loginTitle}</h1>
        <p className="text-sm text-zinc-700">{dict.auth.loginSubtitle}</p>
      </header>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-email" className="text-sm font-semibold text-ink">
            {dict.auth.email}
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
            aria-invalid={error !== null}
            aria-describedby={error !== null ? "login-error" : undefined}
            className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-ink"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-password" className="text-sm font-semibold text-ink">
            {dict.auth.password}
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
            }}
            aria-invalid={error !== null}
            aria-describedby={error !== null ? "login-error" : undefined}
            className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-ink"
          />
        </div>
        {error !== null && (
          <p id="login-error" role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-bold text-white transition-opacity disabled:opacity-50"
        >
          <LogIn size={16} aria-hidden="true" />
          {busy ? dict.auth.signingIn : dict.auth.signIn}
        </button>
      </form>

      <section aria-label={dict.auth.demoCredentials} className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-zinc-700">{dict.auth.demoCredentials}</h2>
        {DEMO_ACCOUNTS.map((account) => (
          <button
            key={account.email}
            type="button"
            onClick={() => {
              setEmail(account.email);
              setPassword(account.password);
            }}
            className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-start text-sm shadow-sm transition-colors hover:border-pitch"
          >
            <span className="flex items-center gap-2 font-medium text-ink">
              <KeyRound size={14} aria-hidden="true" className="text-pitch" />
              {dict.auth[account.labelKey]}
            </span>
            <span className="font-mono text-xs text-zinc-600">
              {account.email} · {account.password}
            </span>
          </button>
        ))}
        <p className="text-xs text-zinc-600">{formatMessage(dict.common.simulatedBadge, {})}</p>
      </section>
    </main>
  );
}
