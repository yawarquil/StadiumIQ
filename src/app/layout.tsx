import type { Metadata } from "next";
import { Archivo, Noto_Sans_Arabic } from "next/font/google";
import { type ReactNode } from "react";
import { AppProviders } from "./AppProviders";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  variable: "--font-archivo",
  display: "swap",
});

// `preload: false` is deliberate: next/font preloads by default, which would
// force-download the ~166KB Arabic face on every page (defeating the
// unicode-range gating). With preload off, non-Arabic pages never fetch it;
// it loads on demand (still `display: swap`) only when Arabic glyphs render.
const notoSansArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  variable: "--font-noto-arabic",
  display: "swap",
  preload: false,
});

/** Site-wide metadata and title template. */
export const metadata: Metadata = {
  title: {
    default: "StadiumIQ — Smart Stadium & Tournament Operations",
    template: "%s · StadiumIQ",
  },
  description:
    "AI nerve center for the FIFA World Cup 2026 Final at MetLife Stadium: dynamic crowd management, smart indoor navigation, real-time decision support and multilingual assistance. All telemetry is a deterministic simulation.",
};

/** Root layout mounting fonts and the app providers. */
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${notoSansArabic.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
