import {
  Alegreya,
  Alegreya_Sans,
  Archivo_Black,
  Bricolage_Grotesque,
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  IBM_Plex_Sans,
  Inter,
  Jost,
  Nunito,
  Outfit,
  Space_Grotesk,
} from "next/font/google";
import type { CardStyle } from "@/lib/public-card/theme";

export const classicDisplay = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-card-display",
});

export const spotlightDisplay = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-card-display",
});

// The themed looks. Not preloaded: a visitor downloads only the card's own.
const inter = Inter({ subsets: ["latin"], variable: "--font-card-body", preload: false });
const interDisplay = Inter({ subsets: ["latin"], weight: ["700"], variable: "--font-card-display", preload: false });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-card-body", preload: false });
const archivo = Archivo_Black({ subsets: ["latin"], weight: "400", variable: "--font-card-display", preload: false });
const groteskBody = Space_Grotesk({ subsets: ["latin"], variable: "--font-card-body", preload: false });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-card-body", preload: false });
const outfitDisplay = Outfit({ subsets: ["latin"], weight: ["700"], variable: "--font-card-display", preload: false });
const jost = Jost({ subsets: ["latin"], variable: "--font-card-body", preload: false });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["600"], variable: "--font-card-display", preload: false });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-card-body", preload: false });
const fraunces = Fraunces({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-card-display", preload: false });
const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-card-body", preload: false });
const plexDisplay = IBM_Plex_Sans({ subsets: ["latin"], weight: ["600"], variable: "--font-card-display", preload: false });
const alegreyaSans = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-card-body", preload: false });
const alegreya = Alegreya({ subsets: ["latin"], weight: ["700"], variable: "--font-card-display", preload: false });

const both = (body: { variable: string }, display: { variable: string }) =>
  `${body.variable} ${display.variable} font-[family-name:var(--font-card-body)]`;

/** The classes that give a card look its fonts. */
export const CARD_FONTS: Record<CardStyle, string> = {
  classic: classicDisplay.variable,
  spotlight: spotlightDisplay.variable,
  clean: both(inter, interDisplay),
  bold: both(dmSans, archivo),
  midnight: both(groteskBody, spotlightDisplay),
  naija: both(outfit, outfitDisplay),
  studio: both(jost, cormorant),
  warm: both(nunito, fraunces),
  corporate: both(plex, plexDisplay),
  craft: both(alegreyaSans, alegreya),
};
