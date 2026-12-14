"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import PrimeReact, { PrimeReactProvider } from "primereact/api";
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
} from "@/lib/themeStorage";

const THEME_NAMES = {
  light: "lara-light-blue",
  dark: "lara-dark-blue",
};

export function PrimeProvider({ children }) {
  const themeMode = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const currentThemeRef = useRef("lara-light-blue");

  useEffect(() => {
    const isDark = themeMode === "dark";
    const targetTheme = isDark ? THEME_NAMES.dark : THEME_NAMES.light;
    const prevTheme = currentThemeRef.current;

    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = isDark ? "dark" : "light";

    const linkElement = document.getElementById("theme-link");
    if (!linkElement) {
      return;
    }

    if (prevTheme !== targetTheme && typeof PrimeReact?.changeTheme === "function") {
      PrimeReact.changeTheme(prevTheme, targetTheme, "theme-link", () => {
        currentThemeRef.current = targetTheme;
      });
    } else {
      const targetHref = `/themes/${targetTheme}/theme.css`;
      if (linkElement.getAttribute("href") !== targetHref) {
        linkElement.setAttribute("href", targetHref);
      }
      currentThemeRef.current = targetTheme;
    }
  }, [themeMode]);

  return (
    <PrimeReactProvider value={{ ripple: true }}>
      {children}
    </PrimeReactProvider>
  );
}
