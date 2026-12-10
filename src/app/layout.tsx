import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/PwaRegister";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#C85A32",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Ibba Kos Makassar — Kos Khusus Wanita Dekat Kampus 2 PNUP",
  description:
    "Kos khusus wanita di Jl. Nipah 4, Lorong 1 BTP, Moncongloe, Makassar — dekat Kampus 2 Politeknik Negeri Ujung Pandang. 10 kamar fasilitas lengkap, parkir luas, CCTV, area jemur, dan sampah gratis.",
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
    title: "Ibba Kos Makassar — Kos Khusus Wanita Dekat Kampus 2 PNUP",
    description:
      "Cek ketersediaan 10 kamar kos khusus wanita di BTP / Moncongloe Makassar, dekat Kampus 2 Politeknik Negeri Ujung Pandang.",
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
