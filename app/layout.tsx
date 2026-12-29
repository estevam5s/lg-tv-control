import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Abertura from "./abertura";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://lg-tv-control.vercel.app"),
  title: { default: "Sala de Controle · TV LG", template: "%s · Sala de Controle" },
  description: "Controle completo da TV LG webOS pela rede de casa.",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/brand/favicon.ico", sizes: "48x48" }], apple: "/brand/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Controle TV", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0c0d0f", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans"><Abertura />{children}</body>
    </html>
  );
}
