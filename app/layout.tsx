import type { Metadata, Viewport } from "next";
import { Fraunces, DM_Sans, Caveat } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const body = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const hand = Caveat({
  subsets: ["latin"],
  variable: "--font-hand",
  weight: ["400", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Malu's Movieclub",
  description:
    "Malu picks the films and series, Daniel watches them, and Bongo and Freud keep score. A very small film club with a very large sofa.",
  openGraph: {
    title: "Malu's Movieclub",
    description:
      "Malu picks the films and series. Daniel watches them. Bongo and Freud keep score.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#f3e4c3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
