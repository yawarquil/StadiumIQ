"use client";

import Link from "next/link";
import { ArrowRight, HeartHandshake, Radar, Sparkles } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** Localized landing hero + one card per role surface (fan · ops · volunteer). */
export function LandingContent() {
  const { dict } = useI18n();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-14 py-8">
      <section className="flex flex-col items-start gap-5">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-pitch">
          {dict.landing.matchLabel}
        </p>
        <h1 className="max-w-3xl text-balance text-5xl font-black leading-[1.05] tracking-tight text-ink sm:text-6xl">
          {dict.landing.heroTitle}
        </h1>
        <p className="max-w-2xl text-pretty text-lg leading-8 text-zinc-700">
          {dict.landing.heroSubtitle}
        </p>
        <p className="rounded-full border border-zinc-300 bg-white px-4 py-1.5 text-sm font-medium text-zinc-700">
          {dict.common.simulatedBadge}
        </p>
      </section>

      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <article className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <Sparkles size={22} aria-hidden="true" className="text-pitch" />
          <h2 className="text-xl font-bold text-ink">{dict.landing.fanCardTitle}</h2>
          <p className="flex-1 text-sm leading-6 text-zinc-700">{dict.landing.fanCardBody}</p>
          <Link
            href="/assistant"
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-pitch px-4 text-sm font-semibold text-white transition-colors hover:bg-pitch/90"
          >
            {dict.landing.enterFan}
            <ArrowRight size={15} aria-hidden="true" className="rtl:-scale-x-100" />
          </Link>
        </article>

        <article className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <Radar size={22} aria-hidden="true" className="text-ink" />
          <h2 className="text-xl font-bold text-ink">{dict.landing.opsCardTitle}</h2>
          <p className="flex-1 text-sm leading-6 text-zinc-700">{dict.landing.opsCardBody}</p>
          <Link
            href="/ops"
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink/90"
          >
            {dict.landing.enterOps}
            <ArrowRight size={15} aria-hidden="true" className="rtl:-scale-x-100" />
          </Link>
        </article>

        <article className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <HeartHandshake size={22} aria-hidden="true" className="text-amber-700" />
          <h2 className="text-xl font-bold text-ink">{dict.landing.volunteerCardTitle}</h2>
          <p className="flex-1 text-sm leading-6 text-zinc-700">{dict.landing.volunteerCardBody}</p>
          <Link
            href="/volunteer"
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-ink px-4 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
          >
            {dict.landing.enterVolunteer}
            <ArrowRight size={15} aria-hidden="true" className="rtl:-scale-x-100" />
          </Link>
        </article>
      </section>
    </div>
  );
}
