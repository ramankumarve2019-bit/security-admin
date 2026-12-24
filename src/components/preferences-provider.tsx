"use client";

import * as React from "react";
import {
  DEFAULT_PREFERENCES,
  readStoredPreferences,
  resolveTheme,
  writeStoredPreferences,
  type Preferences,
} from "@/lib/preferences";

type PreferencesContextValue = {
  preferences: Preferences;
  /** Theme currently applied to the document. */
  resolvedTheme: "light" | "dark";
  setPreference: <K extends keyof Preferences>(
    key: K,
    value: Preferences[K],
  ) => void;
  resetPreferences: () => void;
};

const PreferencesContext = React.createContext<PreferencesContextValue | null>(
  null,
);

let cachedPreferences: Preferences | null = null;
const preferenceListeners = new Set<() => void>();
const themeListeners = new Set<() => void>();
let systemThemeQuery: MediaQueryList | null = null;

function getPreferencesSnapshot(): Preferences {
  if (!cachedPreferences) cachedPreferences = readStoredPreferences();
  return cachedPreferences;
}

function getServerPreferencesSnapshot(): Preferences {
  return DEFAULT_PREFERENCES;
}

function subscribeToPreferences(listener: () => void) {
  preferenceListeners.add(listener);
  return () => {
    preferenceListeners.delete(listener);
  };
}

function handleSystemThemeChange() {
  for (const listener of themeListeners) listener();
}

function subscribeToTheme(listener: () => void) {
  if (!systemThemeQuery) {
    systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    systemThemeQuery.addEventListener("change", handleSystemThemeChange);
  }
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

function getThemeSnapshot(): "light" | "dark" {
  const preferences = getPreferencesSnapshot();
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return resolveTheme(preferences.theme, dark);
}

function getServerThemeSnapshot(): "light" | "dark" {
  return "light";
}

function applyToDocument(preferences: Preferences) {
  const root = document.documentElement;
  const dark =
    resolveTheme(
      preferences.theme,
      window.matchMedia("(prefers-color-scheme: dark)").matches,
    ) === "dark";

  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  root.setAttribute("data-accent", preferences.accent);
  root.setAttribute("data-density", preferences.density);
  root.setAttribute("data-motion", preferences.motion);
}

function updatePreferences(next: Preferences) {
  cachedPreferences = next;
  writeStoredPreferences(next);
  applyToDocument(next);
  for (const listener of preferenceListeners) listener();
  for (const listener of themeListeners) listener();
}

/**
 * Provides the console preferences (theme, accent, density, motion) and keeps
 * the document in sync with them.
 */
export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const preferences = React.useSyncExternalStore(
    subscribeToPreferences,
    getPreferencesSnapshot,
    getServerPreferencesSnapshot,
  );
  const resolvedTheme = React.useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  const setPreference = React.useCallback(
    <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
      updatePreferences({ ...getPreferencesSnapshot(), [key]: value });
    },
    [],
  );

  const resetPreferences = React.useCallback(() => {
    updatePreferences({ ...DEFAULT_PREFERENCES });
  }, []);

  const value = React.useMemo(
    () => ({ preferences, resolvedTheme, setPreference, resetPreferences }),
    [preferences, resolvedTheme, setPreference, resetPreferences],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

/** Reads the console preferences. Must be used inside `PreferencesProvider`. */
export function usePreferences() {
  const context = React.useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used inside PreferencesProvider");
  }
  return context;
}
