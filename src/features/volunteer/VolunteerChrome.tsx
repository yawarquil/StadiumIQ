"use client";

import Link from "next/link";
import { createContext, useContext, type ReactNode } from "react";
import { LiveAnnouncer } from "@/components/LiveAnnouncer";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** The volunteer's assigned post, provided by the layout from the session. */
const PostContext = createContext<string>("gate-c");
/** Read the volunteer's assigned post from context. */
export const useVolunteerPost = (): string => useContext(PostContext);

/** Dark chrome for the Volunteer Hub (shares the ops control-room register). */
export function VolunteerChrome({
  userName,
  post,
  children,
}: {
  readonly userName: string | null;
  readonly post: string;
  readonly children: ReactNode;
}) {
  const { dict } = useI18n();

  const signOut = async (): Promise<void> => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  return (
    <PostContext.Provider value={post}>
      <div className="flex min-h-dvh flex-col bg-bg font-sans text-fg">
        <header className="sticky top-0 z-30 border-b border-edge bg-surface/80 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
          <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <Link href="/" className="text-lg font-black tracking-tight text-cloud">
                {dict.common.appName}
              </Link>
              <span className="rounded bg-ink-soft px-1.5 py-0.5 text-[10px] font-extrabold tracking-[0.2em] text-live">
                {dict.nav.volunteer.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <ThemeToggle />
              <LocaleSwitcher />
              {userName !== null && (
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
              )}
            </div>
          </div>
        </header>
        <main id="main" className="flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
        <LiveAnnouncer />
      </div>
    </PostContext.Provider>
  );
}
