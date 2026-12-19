import { Bricolage_Grotesque, Space_Grotesk } from "next/font/google";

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
