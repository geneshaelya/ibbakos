import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/PwaRegister";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#C85A32",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Ibba Kos Makassar — Kos Nyaman di BTP / Moncongloe",
  description:
    "Temukan kamar kos siap huni di Ibba Kos Makassar (Jl. Nipah 4, Lorong 1 BTP, Moncongloe). Cek ketersediaan kamar secara real-time, kamar mandi dalam, dan kontak pengelola langsung.",
  applicationName: "Ibba Kos",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Ibba Kos",
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    title: "Ibba Kos Makassar — Kos Nyaman & Strategis",
    description:
      "Cek ketersediaan kamar kos secara real-time di Ibba Kos Makassar, lengkap dengan foto asli kamar dan kontak pengelola.",
    type: "website",
    locale: "id_ID",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#FAFAFA] text-[#111315] antialiased selection:bg-[#C85A32]/20 selection:text-[#111315]">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
