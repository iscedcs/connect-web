import type { CSSProperties } from "react";

export type CardStyle = "classic" | "spotlight";

export function normalizeCardStyle(value: unknown): CardStyle {
  return value === "spotlight" ? "spotlight" : "classic";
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

const PALETTES: Record<CardStyle, { dark: Palette; light: Palette }> = {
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
  const base = { ...PALETTES[style][isLight ? "light" : "dark"] };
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
    } as CSSProperties,
  };
}
