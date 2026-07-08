"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** Light/dark theme switch — a 44px icon button shown in every app header. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const { dict } = useI18n();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dict.common.toggleTheme}
      aria-pressed={isDark}
      title={dict.common.toggleTheme}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-line text-fg-muted transition-colors hover:border-accent hover:text-accent"
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );
}
