"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { WifiOff, X } from "lucide-react";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FanAnnouncements } from "@/components/FanAnnouncements";
import { useI18n } from "@/components/i18n/LocaleProvider";

/**
 * Light "concourse" chrome for every fan-facing page: brand, nav (only
 * routes that exist), locale switcher, offline-AI banner and an honest
 * footer. RTL flips automatically via logical properties.
 */
export function FanShell({
  mockAi,
  children,
}: {
  readonly mockAi: boolean;
  readonly children: ReactNode;
}) {
  const { dict } = useI18n();
  const pathname = usePathname();

  const links = [
    { href: "/", label: dict.nav.home },
    { href: "/assistant", label: dict.nav.assistant },
    { href: "/navigate", label: dict.nav.navigate },
    { href: "/match", label: dict.nav.match },
    { href: "/food", label: dict.nav.food },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/80 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 sm:px-6">
          <Link href="/" className="text-lg font-black tracking-tight text-fg">
            {dict.common.appName}
          </Link>
          <nav aria-label={dict.a11y.mainNavigation} className="flex flex-wrap items-center gap-1">
            {links.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold transition-colors ${
                    active ? "bg-pitch/10 text-pitch" : "text-fg-muted hover:text-fg"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LocaleSwitcher />
          </div>
        </div>
      </header>

      {mockAi && <OfflineAiBanner />}
      <FanAnnouncements />

      <main id="main" className="flex flex-1 flex-col px-4 py-8 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-fg-muted sm:px-6">
          <span>{dict.common.simulatedBadge}</span>
          <span className="max-w-xl">{dict.landing.disclaimer}</span>
        </div>
      </footer>
    </div>
  );
}

/** Dismissible zero-config notice (session-scoped). */
function OfflineAiBanner() {
  const { dict } = useI18n();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync with sessionStorage after hydration
    setDismissed(window.sessionStorage.getItem("stadiumiq.offlineAiDismissed") === "1");
  }, []);

  if (dismissed) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <p className="flex items-center gap-2 text-sm font-medium text-amber-900">
          <WifiOff size={15} aria-hidden="true" />
          {dict.common.offlineAiBanner}
        </p>
        <button
          type="button"
          aria-label={dict.common.offlineAiDismiss}
          onClick={() => {
            window.sessionStorage.setItem("stadiumiq.offlineAiDismissed", "1");
            setDismissed(true);
          }}
          className="flex h-8 w-8 items-center justify-center rounded-md text-amber-900 hover:bg-amber-100"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
