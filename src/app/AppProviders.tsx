"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { useTelemetryStore } from "@/components/telemetry/store";
import { DemoBar } from "@/features/demo/DemoBar";
import { SkipLink } from "@/components/SkipLink";

/**
 * Establishes the single app-wide telemetry connection — unless the finale
 * demo has taken over the store (connection === "demo"), in which case the
 * live stream stays closed so the two sources never fight.
 *
 * The transport module (and its zod payload schema) is imported lazily so it
 * stays out of every route's first-load JS — telemetry connects just after
 * paint, in an effect, which is when it's needed anyway.
 */
function TelemetryLink() {
  const connection = useTelemetryStore((state) => state.connection);
  const demoActive = connection === "demo";
  useEffect(() => {
    if (demoActive) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    void import("@/components/telemetry/transport").then(({ connectTelemetry }) => {
      if (!cancelled) dispose = connectTelemetry();
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [demoActive]);
  return null;
}

/** Client-side providers mounted once in the root layout. */
export function AppProviders({ children }: { readonly children: ReactNode }) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <SkipLink />
        <TelemetryLink />
        {children}
        <Suspense fallback={null}>
          <DemoBar />
        </Suspense>
      </LocaleProvider>
    </ThemeProvider>
  );
}
