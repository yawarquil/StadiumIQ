"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { LocaleProvider } from "@/features/i18n/LocaleProvider";
import { connectTelemetry } from "@/features/telemetry/transport";
import { useTelemetryStore } from "@/features/telemetry/store";
import { DemoBar } from "@/features/demo/DemoBar";

/**
 * Establishes the single app-wide telemetry connection — unless the finale
 * demo has taken over the store (connection === "demo"), in which case the
 * live stream stays closed so the two sources never fight.
 */
function TelemetryLink() {
  const connection = useTelemetryStore((state) => state.connection);
  const demoActive = connection === "demo";
  useEffect(() => {
    if (demoActive) return;
    return connectTelemetry();
  }, [demoActive]);
  return null;
}

/** Client-side providers mounted once in the root layout. */
export function AppProviders({ children }: { readonly children: ReactNode }) {
  return (
    <LocaleProvider>
      <TelemetryLink />
      {children}
      <Suspense fallback={null}>
        <DemoBar />
      </Suspense>
    </LocaleProvider>
  );
}
