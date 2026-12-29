import { Geist_Mono, Inter_Tight } from "next/font/google";

/**
 * The site's fonts, loaded once. Inter Tight is the variable font, so every
 * weight from 100 to 900 comes from one file per subset. Loading it with a
 * list of weights in several places made separate Google Fonts requests, and
 * some of those answers broke the Turbopack build on Vercel.
 */
export const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--inter-tight",
});

export const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});
