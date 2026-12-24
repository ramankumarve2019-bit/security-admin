/**
 * Console preferences that belong to a single browser profile.
 *
 * The values are stored in `localStorage` and mirrored onto the `<html>`
 * element as `data-accent`, `data-density` and `data-motion` attributes plus
 * the `dark` class, so the styling layer can react to them without React.
 */

export type ThemeMode = "light" | "dark" | "system";
export type AccentColor = "blue" | "violet" | "emerald" | "amber";
export type DensityMode = "comfortable" | "compact";
export type MotionMode = "full" | "reduced";

export type Preferences = {
  theme: ThemeMode;
  accent: AccentColor;
  density: DensityMode;
  motion: MotionMode;
  showReadNotifications: boolean;
  showNotificationBadge: boolean;
  showAnnouncements: boolean;
  showMessages: boolean;
  showNotifications: boolean;
};

export const PREFERENCES_STORAGE_KEY = "sentinel.preferences";

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "system",
  accent: "blue",
  density: "comfortable",
  motion: "full",
  showReadNotifications: true,
  showNotificationBadge: true,
  showAnnouncements: true,
  showMessages: true,
  showNotifications: true,
};

export const THEME_OPTIONS: { value: ThemeMode; label: string; hint: string }[] = [
  { value: "light", label: "Light", hint: "Always use the light palette" },
  { value: "dark", label: "Dark", hint: "Always use the dark palette" },
  { value: "system", label: "System", hint: "Follow the operating system setting" },
];

export const ACCENT_OPTIONS: { value: AccentColor; label: string; swatch: string }[] = [
  { value: "blue", label: "Blue", swatch: "#1c64f2" },
  { value: "violet", label: "Violet", swatch: "#7c3aed" },
  { value: "emerald", label: "Emerald", swatch: "#059669" },
  { value: "amber", label: "Amber", swatch: "#d97706" },
];

export const DENSITY_OPTIONS: { value: DensityMode; label: string; hint: string }[] = [
  { value: "comfortable", label: "Comfortable", hint: "Roomy rows and padding" },
  { value: "compact", label: "Compact", hint: "More records per screen" },
];

export const MOTION_OPTIONS: { value: MotionMode; label: string; hint: string }[] = [
  { value: "full", label: "Full", hint: "Keep interface animations" },
  { value: "reduced", label: "Reduced", hint: "Remove transitions and animations" },
];

export const THEME_VALUES: ThemeMode[] = ["light", "dark", "system"];
export const ACCENT_VALUES: AccentColor[] = ["blue", "violet", "emerald", "amber"];
export const DENSITY_VALUES: DensityMode[] = ["comfortable", "compact"];
export const MOTION_VALUES: MotionMode[] = ["full", "reduced"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Reads the stored preferences, ignoring unknown or malformed values. */
export function readStoredPreferences(): Preferences {
  if (typeof window === "undefined") return { ...DEFAULT_PREFERENCES };

  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...DEFAULT_PREFERENCES };

    return {
      theme: THEME_VALUES.includes(parsed.theme as ThemeMode)
        ? (parsed.theme as ThemeMode)
        : DEFAULT_PREFERENCES.theme,
      accent: ACCENT_VALUES.includes(parsed.accent as AccentColor)
        ? (parsed.accent as AccentColor)
        : DEFAULT_PREFERENCES.accent,
      density: DENSITY_VALUES.includes(parsed.density as DensityMode)
        ? (parsed.density as DensityMode)
        : DEFAULT_PREFERENCES.density,
      motion: MOTION_VALUES.includes(parsed.motion as MotionMode)
        ? (parsed.motion as MotionMode)
        : DEFAULT_PREFERENCES.motion,
      showReadNotifications:
        typeof parsed.showReadNotifications === "boolean"
          ? parsed.showReadNotifications
          : DEFAULT_PREFERENCES.showReadNotifications,
      showNotificationBadge:
        typeof parsed.showNotificationBadge === "boolean"
          ? parsed.showNotificationBadge
          : DEFAULT_PREFERENCES.showNotificationBadge,
      showAnnouncements:
        typeof parsed.showAnnouncements === "boolean"
          ? parsed.showAnnouncements
          : DEFAULT_PREFERENCES.showAnnouncements,
      showMessages:
        typeof parsed.showMessages === "boolean"
          ? parsed.showMessages
          : DEFAULT_PREFERENCES.showMessages,
      showNotifications:
        typeof parsed.showNotifications === "boolean"
          ? parsed.showNotifications
          : DEFAULT_PREFERENCES.showNotifications,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

/** Persists the preferences for the current browser profile. */
export function writeStoredPreferences(preferences: Preferences) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify(preferences),
    );
  } catch {
    // Storage can be unavailable in private browsing modes.
  }
}

/** Resolves the effective theme for the given mode. */
export function resolveTheme(
  mode: ThemeMode,
  prefersDark: boolean,
): "light" | "dark" {
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  return prefersDark ? "dark" : "light";
}

/**
 * Inline script executed before the first paint. It applies the stored
 * preferences to the document so the first frame already uses the right
 * palette instead of flashing the default one.
 */
export function preferencesBootstrapScript(): string {
  const defaults = JSON.stringify(DEFAULT_PREFERENCES);
  const key = JSON.stringify(PREFERENCES_STORAGE_KEY);

  return (
    `(function(){try{` +
    `var d=${defaults};var p={};` +
    `var raw=window.localStorage.getItem(${key});` +
    `if(raw){var parsed=JSON.parse(raw);if(parsed&&typeof parsed==="object"){p=parsed;}}` +
    `var t=d.theme;if(p.theme==="light"||p.theme==="dark"||p.theme==="system"){t=p.theme;}` +
    `var a=d.accent;if(["blue","violet","emerald","amber"].indexOf(p.accent)>-1){a=p.accent;}` +
    `var de=d.density;if(p.density==="comfortable"||p.density==="compact"){de=p.density;}` +
    `var m=d.motion;if(p.motion==="full"||p.motion==="reduced"){m=p.motion;}` +
    `var dark=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);` +
    `var el=document.documentElement;` +
    `el.classList.toggle("dark",dark);` +
    `el.style.colorScheme=dark?"dark":"light";` +
    `el.setAttribute("data-accent",a);` +
    `el.setAttribute("data-density",de);` +
    `el.setAttribute("data-motion",m);` +
    `}catch(e){}})();`
  );
}
