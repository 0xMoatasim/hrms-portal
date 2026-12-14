"use client";

import { useSyncExternalStore } from "react";
import { Button } from "primereact/button";
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
  toggleThemeMode,
} from "@/lib/themeStorage";

export function ThemeToggle() {
  const mode = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  const isDark = mode === "dark";

  return (
    <Button
      type="button"
      size="small"
      severity="secondary"
      outlined
      icon={isDark ? "pi pi-sun" : "pi pi-moon"}
      label={isDark ? "Light" : "Dark"}
      onClick={toggleThemeMode}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      style={{
        borderWidth: "1.5px",
        borderColor: isDark ? "#94a3b8" : "#64748b",
        color: isDark ? "#f8fafc" : "#0f172a",
        backgroundColor: isDark
          ? "rgba(30, 41, 59, 0.8)"
          : "rgba(241, 245, 249, 0.95)",
      }}
    />
  );
}
