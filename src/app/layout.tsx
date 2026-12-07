import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "廟街夜市神射手 3D · Temple Street Shooter 3D",
  description:
    "香港廟街夜市射擊場 3D 第一身射擊遊戲：汽槍射波子、招財貓、黑白淡奶罐、霓虹招牌，三種模式考你眼界。A first-person cork-gun shooting gallery set in a Temple Street night market diorama.",
  applicationName: "Temple Street Shooter 3D",
  authors: [{ name: "Jacky", url: "https://github.com/jackyson123" }],
  keywords: [
    "廟街",
    "Temple Street",
    "香港",
    "夜市",
    "shooting gallery",
    "3D game",
    "Three.js",
    "Next.js",
    "arcade",
    "Hong Kong",
  ],
  openGraph: {
    title: "廟街夜市神射手 3D · Temple Street Shooter 3D",
    description: "一槍一個夜市大獎。Warm bulbs, neon signs, and a cork gun.",
    type: "website",
    locale: "zh_HK",
    images: ["/og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "廟街夜市神射手 3D",
    description: "一槍一個夜市大獎。",
    images: ["/og.png"],
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0d0709",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-HK">
      <body>{children}</body>
    </html>
  );
}
