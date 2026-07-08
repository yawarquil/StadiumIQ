"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";
import { LiveAnnouncer } from "@/components/LiveAnnouncer";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useTelemetryStore } from "@/components/telemetry/store";

/** Control-room chrome shared by every /ops page (themes light/dark). */
export function OpsShell({
  userName,
  children,
}: {
  readonly userName: string | null;
  readonly children: ReactNode;
}) {
  const { dict } = useI18n();

  return (
    <div className="flex min-h-dvh flex-col bg-bg font-sans text-fg">
      <header className="sticky top-0 z-30 border-b border-edge bg-surface/80 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="text-lg font-black tracking-tight text-cloud">
              {dict.common.appName}
            </Link>
            <span className="rounded bg-ink-soft px-1.5 py-0.5 text-[10px] font-extrabold tracking-[0.2em] text-live">
              OPS
            </span>
          </div>
          <SimStatus />
          <div className="flex items-center gap-4">
            <span className="hidden rounded-full border border-edge px-3 py-1 text-xs font-medium text-cloud-muted xl:inline">
              {dict.common.simulatedBadge}
            </span>
            <ConnectionBadge />
            <ThemeToggle />
            <LocaleSwitcher />
            {userName !== null && <SignOutChip userName={userName} />}
          </div>
        </div>
        <OpsNav />
      </header>
      <main id="main" className="flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
      <LiveAnnouncer />
    </div>
  );
}

/** Signed-in user chip with sign-out. */
function SignOutChip({ userName }: { readonly userName: string }) {
  const { dict } = useI18n();
  const signOut = async (): Promise<void> => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };
  return (
    <span className="flex items-center gap-2">
      <span className="text-sm font-semibold text-cloud">{userName}</span>
      <button
        type="button"
        onClick={() => {
          void signOut();
        }}
        className="min-h-11 rounded-md border border-edge px-2.5 text-xs font-medium text-cloud-muted transition-colors hover:border-live hover:text-live"
      >
        {dict.nav.logout}
      </button>
    </span>
  );
}

/** Section navigation for the ops surfaces. */
function OpsNav() {
  const { dict } = useI18n();
  const pathname = usePathname();
  const links = [
    { href: "/ops", label: dict.nav.opsDashboard },
    { href: "/ops/incidents", label: dict.nav.incidents },
    { href: "/ops/announcements", label: dict.nav.announcements },
    { href: "/ops/ask", label: dict.nav.askOps },
  ];

  return (
    <nav aria-label={dict.a11y.mainNavigation} className="border-t border-edge/60">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 text-sm font-semibold transition-colors ${
                active
                  ? "border-live text-live"
                  : "border-transparent text-cloud-muted hover:text-cloud"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** Match period + clock straight from the telemetry stream. */
function SimStatus() {
  const { dict } = useI18n();
  const snapshot = useTelemetryStore((state) => state.snapshot);
  if (!snapshot) return <span className="text-sm text-cloud-muted">{dict.common.loading}</span>;

  const periodLabel = {
    pre: dict.match.preMatch,
    "1H": dict.match.firstHalf,
    HT: dict.match.halftime,
    "2H": dict.match.secondHalf,
    FT: dict.match.fullTime,
  }[snapshot.clock.period];

  return (
    <p className="flex items-baseline gap-2 text-sm">
      <span className="font-semibold">{periodLabel}</span>
      <span className="font-mono text-base font-bold tabular-nums text-warn">
        {snapshot.clock.display}
      </span>
    </p>
  );
}

/** Live / reconnecting / polling indicator for the shared stream. */
function ConnectionBadge() {
  const { dict } = useI18n();
  const connection = useTelemetryStore((state) => state.connection);

  if (connection === "live" || connection === "demo") {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-semibold text-live">
        <span aria-hidden="true" className="live-dot inline-block h-2 w-2 rounded-full bg-live" />
        {connection === "demo" ? dict.common.demoRunning : dict.common.live}
      </span>
    );
  }
  if (connection === "polling") {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-warn">
        <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-gold" />
        {dict.common.pollingFallback}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-cloud-muted">
      <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-cloud-muted" />
      {dict.common.reconnecting}
    </span>
  );
}
