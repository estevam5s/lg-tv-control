import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TvProvider } from "@/components/tv-provider";
import { Shell } from "@/components/shell";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sala de Controle · TV LG",
  description: "Controle completo da TV LG webOS pela rede de casa.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Controle TV", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0c0d0f",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <TvProvider>
          <Shell>{children}</Shell>
        </TvProvider>
      </body>
    </html>
  );
}
