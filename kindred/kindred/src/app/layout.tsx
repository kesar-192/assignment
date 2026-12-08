import type { Metadata } from "next";
import { Newsreader, Inter } from "next/font/google";
import "./globals.css";

const serif = Newsreader({ subsets: ["latin"], variable: "--font-serif", style: ["normal", "italic"], display: "swap", adjustFontFallback: false });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap", adjustFontFallback: true });

export const metadata: Metadata = {
  title: "Kindred | AI-powered outreach for networking & recruiting",
  description: "Kindred finds people relevant to you and drafts personalized outreach based on what you have in common.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
