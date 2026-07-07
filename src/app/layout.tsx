import type { Metadata } from "next";
import { type ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "StadiumIQ — Smart Stadium & Tournament Operations",
    template: "%s · StadiumIQ",
  },
  description:
    "AI nerve center for the FIFA World Cup 2026 Final at MetLife Stadium: dynamic crowd management, smart indoor navigation, real-time decision support and multilingual assistance. All telemetry is a deterministic simulation.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:font-medium focus:text-blue-800 focus:shadow-lg"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
