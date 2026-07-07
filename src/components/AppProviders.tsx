"use client";

import { useEffect, type ReactNode } from "react";
import { LocaleProvider } from "@/features/i18n/LocaleProvider";
import { connectTelemetry } from "@/features/telemetry/transport";

/** Establishes the single app-wide telemetry connection. Renders nothing. */
function TelemetryLink() {
  useEffect(() => connectTelemetry(), []);
  return null;
}

/** Client-side providers mounted once in the root layout. */
export function AppProviders({ children }: { readonly children: ReactNode }) {
  return (
    <LocaleProvider>
      <TelemetryLink />
      {children}
    </LocaleProvider>
  );
}
