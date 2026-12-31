import type { CSSProperties } from "react";

/** Looks every plan can use; each has a dark and a light palette. */
type BaseStyle = "classic" | "spotlight";
/** Pro Plus looks, each with the one palette it was designed in. */
export const THEMED_STYLES = ["clean", "bold", "midnight", "naija", "studio", "warm", "corporate", "craft"] as const;
export type ThemedStyle = (typeof THEMED_STYLES)[number];
export type CardStyle = BaseStyle | ThemedStyle;

export function isThemedStyle(value: unknown): value is ThemedStyle {
  return (THEMED_STYLES as readonly unknown[]).includes(value);
}

export function normalizeCardStyle(value: unknown): CardStyle {
  return value === "spotlight" || isThemedStyle(value) ? value : "classic";
}

type Palette = {
  bg: string;
  surf: string;
  surf2: string;
  bd: string;
  tx: string;
  mu: string;
  fa: string;
  ac: string;
  on: string;
  sheet: string;
};

export const THEMED_PALETTES: Record<ThemedStyle, Palette & { radius: string }> = {
  clean: {
    bg: "#FFFFFF", surf: "#F9FAFB", surf2: "#F3F4F6", bd: "#E5E7EB", tx: "#111827",
    mu: "#4B5563", fa: "#6B7280", ac: "#1D4ED8", on: "#FFFFFF", sheet: "#F9FAFB", radius: "10px",
  },
  bold: {
    bg: "#FFD93D", surf: "#FFFFFF", surf2: "#FFF3C4", bd: "#0A0A0A", tx: "#0A0A0A",
    mu: "#2B2B2B", fa: "#3D3D3D", ac: "#0A0A0A", on: "#FFD93D", sheet: "#FFFFFF", radius: "0px",
  },
  midnight: {
    bg: "#0B1020", surf: "#121A36", surf2: "#16204A", bd: "#3A4572", tx: "#EEF1FA",
    mu: "#A9B3CF", fa: "#8B95B3", ac: "#8FB0FF", on: "#0B1020", sheet: "#121A36", radius: "14px",
  },
  naija: {
    bg: "#FFF8EC", surf: "#FFFFFF", surf2: "#FCEBD0", bd: "rgba(14,77,52,.22)", tx: "#1F1A14",
    mu: "#5A4E3F", fa: "#76695A", ac: "#C2185B", on: "#FFFFFF", sheet: "#FFFFFF", radius: "14px",
  },
  studio: {
    bg: "#EFEBE4", surf: "#F7F4EF", surf2: "#DDD7CC", bd: "rgba(28,27,25,.18)", tx: "#1C1B19",
    mu: "#55524B", fa: "#6D6A62", ac: "#1C1B19", on: "#EFEBE4", sheet: "#F7F4EF", radius: "0px",
  },
  warm: {
    bg: "#FBF3E9", surf: "#FFFAF3", surf2: "#F3E3D0", bd: "rgba(59,42,32,.12)", tx: "#3B2A20",
    mu: "#6B5646", fa: "#7F6B5B", ac: "#A8481F", on: "#FFFFFF", sheet: "#FFFAF3", radius: "26px",
  },
  corporate: {
    bg: "#F3F5F8", surf: "#FFFFFF", surf2: "#E8EDF4", bd: "#DDE3EC", tx: "#0F2A4A",
    mu: "#44566C", fa: "#5B6B80", ac: "#0F2A4A", on: "#FFFFFF", sheet: "#FFFFFF", radius: "6px",
  },
  craft: {
    bg: "#E9DBC2", surf: "#F3E8D4", surf2: "#DFCBA6", bd: "rgba(122,62,29,.35)", tx: "#3A2412",
    mu: "#5E4630", fa: "#75593F", ac: "#7A3E1D", on: "#F8EEDC", sheet: "#F3E8D4", radius: "4px",
  },
};

const PALETTES: Record<BaseStyle, { dark: Palette; light: Palette }> = {
  classic: {
    dark: {
      bg: "#08080C",
      surf: "rgba(255,255,255,.06)",
      surf2: "rgba(255,255,255,.11)",
      bd: "rgba(255,255,255,.12)",
      tx: "#FFFFFF",
      mu: "rgba(255,255,255,.70)",
      fa: "rgba(255,255,255,.58)",
      ac: "#7B93FF",
      on: "#070A1F",
      sheet: "#14141B",
    },
    light: {
      bg: "#F4F5F8",
      surf: "#FFFFFF",
      surf2: "#E9ECF2",
      bd: "rgba(10,10,25,.10)",
      tx: "#0B0B10",
      mu: "rgba(11,11,16,.70)",
      fa: "rgba(11,11,16,.60)",
      ac: "#0EA5E9",
      on: "#031018",
      sheet: "#FFFFFF",
    },
  },
  spotlight: {
    dark: {
      bg: "#0D0B09",
      surf: "#1A1612",
      surf2: "#272019",
      bd: "rgba(255,235,200,.12)",
      tx: "#FFF8EE",
      mu: "rgba(255,248,238,.74)",
      fa: "rgba(255,248,238,.62)",
      ac: "#FFB547",
      on: "#1A1000",
      sheet: "#1A1612",
    },
    light: {
      bg: "#FBF8F3",
      surf: "#FFFFFF",
      surf2: "#F0E9DD",
      bd: "rgba(40,28,10,.12)",
      tx: "#1B1712",
      mu: "rgba(27,23,18,.72)",
      fa: "rgba(27,23,18,.62)",
      ac: "#B45309",
      on: "#FFFFFF",
      sheet: "#FFFFFF",
    },
  },
};

/** What the API sends when the owner never chose anything. */
const DEFAULT_OWNER_THEME = { mode: "light", primary: "#0EA5E9", accent: "#F59E0B" };

const HEX = /^#[0-9a-f]{6}$/i;

function readableOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.4 ? "#0B0B10" : "#FFFFFF";
}

/**
 * Colours for one card. The API always sends a theme, and "never chose" looks
 * the same as the default, so only a theme that differs from the default counts
 * as the owner's choice. Otherwise the look's own palette (dark) is used.
 */
export function resolveCardTheme(
  config: any,
  style: CardStyle,
): { vars: CSSProperties; isLight: boolean } {
  const t = config?.theme;
  const custom =
    t &&
    (t.mode !== DEFAULT_OWNER_THEME.mode ||
      t.primary !== DEFAULT_OWNER_THEME.primary ||
      t.accent !== DEFAULT_OWNER_THEME.accent);
  const isLight = Boolean(custom && t.mode === "light");
  const base = { ...(isThemedStyle(style) ? THEMED_PALETTES[style] : PALETTES[style][isLight ? "light" : "dark"]) };
  if (custom && typeof t.primary === "string" && HEX.test(t.primary)) {
    base.ac = t.primary;
    base.on = readableOn(t.primary);
  }
  return {
    isLight,
    vars: {
      "--c-bg": base.bg,
      "--c-surf": base.surf,
      "--c-surf2": base.surf2,
      "--c-bd": base.bd,
      "--c-tx": base.tx,
      "--c-mu": base.mu,
      "--c-fa": base.fa,
      "--c-ac": base.ac,
      "--c-on": base.on,
      "--c-sheet": base.sheet,
      ...(isThemedStyle(style) && { "--c-r": THEMED_PALETTES[style].radius }),
    } as CSSProperties,
  };
}
