"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, LogIn } from "lucide-react";
import { postJson } from "@/lib/api/client";
import { type Dictionary } from "@/lib/i18n";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";

const DEMO_ACCOUNTS = [
  { email: "ops@stadiumiq.demo", password: "WorldCup2026!", labelKey: "staffDemo" as const },
  {
    email: "volunteer@stadiumiq.demo",
    password: "GateC2026!",
    labelKey: "volunteerDemo" as const,
  },
];

/** Localized message for a failed login response, by HTTP status. */
function loginErrorText(dict: Dictionary, status: number): string {
  if (status === 429) return dict.auth.rateLimited;
  if (status === 0) return dict.errors.genericBody;
  return dict.auth.invalidCredentials;
}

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

  // Accepts explicit credentials so a demo card can fill AND submit in one
  // click (state updates are async, so we pass the values directly).
  const submit = async (creds?: { email: string; password: string }): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const outcome = await postJson<{ role: "staff" | "volunteer" }>("/api/auth/login", {
      email: creds?.email ?? email,
      password: creds?.password ?? password,
    });
    setBusy(false);
    if (!outcome.ok) {
      setError(loginErrorText(dict, outcome.status));
      return;
    }
    const fallback = outcome.data.role === "staff" ? "/ops" : "/volunteer";
    router.push(from ?? fallback);
    router.refresh();
  };

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-16"
    >
      <div className="flex items-center justify-between">
        <Link href="/" className="text-lg font-black tracking-tight text-fg">
          {dict.common.appName}
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LocaleSwitcher />
        </div>
      </div>

      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-black tracking-tight text-fg">{dict.auth.loginTitle}</h1>
        <p className="text-sm text-fg-muted">{dict.auth.loginSubtitle}</p>
      </header>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-email" className="text-sm font-semibold text-fg">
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
            className="min-h-11 rounded-lg border border-line bg-surface px-3 text-sm text-fg"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-password" className="text-sm font-semibold text-fg">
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
            className="min-h-11 rounded-lg border border-line bg-surface px-3 text-sm text-fg"
          />
        </div>
        {error !== null && (
          <p id="login-error" role="alert" className="text-sm font-medium text-alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-fg px-5 text-sm font-bold text-bg transition-opacity disabled:opacity-50"
        >
          <LogIn size={16} aria-hidden="true" />
          {busy ? dict.auth.signingIn : dict.auth.signIn}
        </button>
      </form>

      <section aria-label={dict.auth.demoCredentials} className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-fg-muted">{dict.auth.demoCredentials}</h2>
        {DEMO_ACCOUNTS.map((account) => (
          <button
            key={account.email}
            type="button"
            onClick={() => {
              setEmail(account.email);
              setPassword(account.password);
              void submit(account); // one-click: fill + sign in
            }}
            className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-2 text-start text-sm shadow-sm transition-colors hover:border-pitch"
          >
            <span className="flex items-center gap-2 font-medium text-fg">
              <KeyRound size={14} aria-hidden="true" className="text-pitch" />
              {dict.auth[account.labelKey]}
            </span>
            <span className="font-mono text-xs text-fg-muted">
              {account.email} · {account.password}
            </span>
          </button>
        ))}
        <p className="text-xs text-fg-muted">{dict.common.simulatedBadge}</p>
      </section>
    </main>
  );
}
