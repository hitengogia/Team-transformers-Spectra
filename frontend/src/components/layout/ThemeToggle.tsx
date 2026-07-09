"use client";

import { Moon } from "lucide-react";

/**
 * Spectra's design system (docs/DESIGN.md) is deliberately dark-only — the
 * instrument-panel aesthetic and spectrum-gradient signature element are
 * designed against dark tokens specifically, and no light-mode token set
 * exists yet. Rather than ship a toggle that silently does nothing or half
 * -applies Tailwind's `dark:` variant to an undesigned light theme, this is
 * a visible, honest stub. Wire this up for real once/if a light theme is
 * actually designed — don't just flip `darkMode` behavior on without one.
 */
export function ThemeToggle() {
  return (
    <button
      type="button"
      disabled
      title="Light theme not yet designed — see docs/DESIGN.md"
      className="flex h-8 w-8 items-center justify-center rounded-sm border border-border-hairline text-text-tertiary opacity-50"
    >
      <Moon size={14} />
    </button>
  );
}
