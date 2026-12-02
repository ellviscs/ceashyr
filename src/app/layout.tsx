import type { Metadata, Viewport } from "next";
import { Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("color-scheme");var v=s==="light"||s==="dark"?s:"light dark";var m=document.querySelector('meta[name="color-scheme"]');if(m)m.setAttribute("content",v);document.documentElement.dataset.theme=v==="light dark"?"system":v;}catch(e){}})();`;

export const metadata: Metadata = {
  title: "Ceashyr — Aplikasi Kasir & Stok Kantin KWU HIMATEKPAL ITS",
  description:
    "PWA Kasir sederhana, manajemen katalog produk, pencatatan transaksi otomatis, dan rekap foto laporan kertas (OCR) offline-first.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Ceashyr",
  },
  icons: {
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F4EE" },
    { media: "(prefers-color-scheme: dark)", color: "#161513" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${instrumentSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans min-h-screen bg-ceashyr-mint text-ceashyr-ink antialiased">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
