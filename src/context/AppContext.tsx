import React, { createContext, useContext, useEffect, useState } from "react";
import type { ThemeClassSet } from "../types";
import { themeFactory } from "../utils/styleFactory";

type Theme = "light" | "dark";
export type ThemeMode = "system" | "light" | "dark";

interface AppContextValue {
  theme: Theme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  themeClassSet: ThemeClassSet;

  isCollaborateOpen: boolean;
  openCollaborate: () => void;
  closeCollaborate: () => void;

  isGargantuaOpen: boolean;
  openGargantua: () => void;
  closeGargantua: () => void;

  isMobileDockOpen: boolean;
  setIsMobileDockOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function getSystemTheme(): Theme {
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return "dark";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    if (typeof window !== "undefined") {
      const userSelected = localStorage.getItem("theme_user_selected") === "1";
      const saved = localStorage.getItem("theme");
      if (userSelected && (saved === "light" || saved === "dark")) {
        return saved;
      }
    }
    return "dark";
  });
  const [systemTheme, setSystemTheme] = useState<Theme>(getSystemTheme);
  const [isCollaborateOpen, setIsCollaborateOpen] = useState(false);
  const [isGargantuaOpen, setIsGargantuaOpen] = useState(false);
  const [isMobileDockOpen, setIsMobileDockOpen] = useState(true);

  const theme: Theme = themeMode === "system" ? systemTheme : themeMode;

  // Follow OS/system theme changes live
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? "dark" : "light");
    };
    setSystemTheme(mq.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const isDark = theme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.backgroundColor = isDark ? "#030407" : "#f8fafc";
    try {
      if (themeMode === "system") {
        localStorage.removeItem("theme");
      } else {
        localStorage.setItem("theme", themeMode);
      }
    } catch {}
  }, [theme, themeMode]);

  function toggleTheme() {
    try {
      localStorage.setItem("theme_user_selected", "1");
    } catch {}
    setThemeMode(theme === "dark" ? "light" : "dark");
  }

  return (
    <AppContext.Provider
      value={{
        theme,
        themeMode,
        setThemeMode,
        toggleTheme,
        themeClassSet: themeFactory(theme),
        isCollaborateOpen,
        openCollaborate: () => setIsCollaborateOpen(true),
        closeCollaborate: () => setIsCollaborateOpen(false),
        isGargantuaOpen,
        openGargantua: () => setIsGargantuaOpen(true),
        closeGargantua: () => setIsGargantuaOpen(false),
        isMobileDockOpen,
        setIsMobileDockOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppContext must be used within AppProvider");
  }
  return ctx;
}
