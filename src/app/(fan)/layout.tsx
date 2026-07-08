import { type ReactNode } from "react";
import { FanShell } from "@/features/fan/FanShell";
import { env } from "@/lib/env";

/** Layout for the no-login fan surfaces. */
export default function FanLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <FanShell mockAi={env.mockAi}>{children}</FanShell>;
}
