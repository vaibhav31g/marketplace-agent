import { DM_Mono, Manrope, Syne } from "next/font/google";
import type { Metadata } from "next";
import "./globals.css";

const display = Syne({ variable: "--font-display", subsets: ["latin"] });
const body = Manrope({ variable: "--font-body", subsets: ["latin"] });
const utility = DM_Mono({ variable: "--font-utility", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Scout — AI Marketplace search",
  description: "A local AI buying agent that finds and compares the strongest Marketplace deals.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${display.variable} ${body.variable} ${utility.variable}`}>{children}</body></html>;
}
