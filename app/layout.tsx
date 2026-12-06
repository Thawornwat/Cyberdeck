import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ClientProviders } from "@/components/providers/ClientProviders";
import "./globals.css";

const ibmPlexThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-thai",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CYBERDECK | ร้านจำหน่าย PC Handheld Gaming & อุปกรณ์เสริม",
  description:
    "จำหน่ายเครื่องเล่นเกม PC Handheld แท้ Steam Deck OLED, ASUS ROG Ally X, Lenovo Legion Go, AYANEO พร้อมเปรียบเทียบสเปกและบริการจัดส่งทั่วไทย",
  keywords: [
    "PC Handheld",
    "Steam Deck OLED",
    "ASUS ROG Ally X",
    "Lenovo Legion Go",
    "AYANEO",
    "เครื่องเล่นเกมพกพา",
    "เปรียบเทียบ Handheld",
  ],
  authors: [{ name: "CYBERDECK Thailand" }],
  openGraph: {
    title: "CYBERDECK — PC Handheld Gaming Store",
    description:
      "ศูนย์รวมเครื่องเล่นเกม PC Handheld และอุปกรณ์เสริม เปรียบเทียบสเปกชัดเจน ชำระเงินผ่าน PromptPay QR",
    type: "website",
    locale: "th_TH",
    siteName: "CYBERDECK Thailand",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0b0b0e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`dark ${ibmPlexThai.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#0b0b0e] text-zinc-100 antialiased selection:bg-orange-500/25 selection:text-orange-200">
        <ClientProviders>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </ClientProviders>
      </body>
    </html>
  );
}
