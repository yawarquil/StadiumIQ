"use client";

import Link from "next/link";
import { Compass } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** Localized 404 — replaces the default English-only Next.js page. */
export default function NotFound() {
  const { dict } = useI18n();
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24">
      <Compass size={40} aria-hidden="true" className="text-pitch" />
      <h1 className="text-3xl font-black tracking-tight text-ink">{dict.errors.notFoundTitle}</h1>
      <p className="max-w-md text-center text-base text-zinc-700">{dict.errors.notFoundBody}</p>
      <Link
        href="/"
        className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-pitch px-5 text-sm font-semibold text-white transition-colors hover:bg-pitch/90"
      >
        {dict.nav.home}
      </Link>
    </main>
  );
}
