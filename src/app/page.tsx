import { Fragment, type CSSProperties } from "react";
import Link from "next/link";
import {
  MapPin,
  ShieldCheck,
  Wifi,
  Zap,
  ArrowRight,
  Phone,
  Star,
  ExternalLink,
  Quote,
  Clock,
  Car,
  Trash2,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { syncExpiredContracts } from "@/lib/contracts";
import { getSiteSettings } from "@/lib/site-settings";
import PublicCatalog from "@/components/PublicCatalog";
import ScrollEffects from "@/components/ScrollEffects";
import RoomWalkthrough from "@/components/RoomWalkthrough";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await syncExpiredContracts();

  const [rooms, settings] = await Promise.all([
    prisma.room.findMany({
      orderBy: [{ status: "desc" }, { roomNumber: "asc" }],
    }),
    getSiteSettings(),
  ]);

  const availableCount = rooms.filter((r) => r.status === "kosong").length;
  const waNumber = settings.whatsappNumber;
  const waGeneralLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Halo pengelola ${settings.brandName}, saya ingin bertanya mengenai ketersediaan kamar.`
  )}`;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <ScrollEffects />

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-black/[0.08] bg-[#FAFAFA]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C85A32] text-sm font-extrabold text-white">
              IK
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-[#111315]">
                {settings.brandName}
              </span>
              <span className="hidden text-xs text-[#525866] sm:block">
                {settings.brandSubtitle}
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <a
              href="#katalog"
              className="hidden rounded-xl px-3.5 py-2 text-sm font-medium text-[#525866] transition-colors hover:text-[#111315] sm:inline-flex"
            >
              Kamar
            </a>
            <a
              href="#lokasi"
              className="hidden rounded-xl px-3.5 py-2 text-sm font-medium text-[#525866] transition-colors hover:text-[#111315] sm:inline-flex"
            >
              Lokasi &amp; Ulasan
            </a>
            <Link
              href="/login"
              className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-black/[0.12] bg-white px-4 py-2 text-sm font-semibold text-[#111315] hover:border-black/30"
            >
              Masuk Portal
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Asymmetric Editorial Hero with Real Property Photos */}
        <section className="mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6 lg:pt-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <div className="hero-fade inline-flex flex-wrap items-center gap-2.5 [--d:200ms]">
                <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111315]">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {availableCount > 0
                    ? `${availableCount} Kamar Siap Huni`
                    : "Semua Kamar Sedang Terisi"}
                </span>
                <span className="inline-flex items-center rounded-full bg-[#C85A32]/12 px-3 py-1.5 text-xs font-bold text-[#C85A32]">
                  Khusus Wanita &bull; Dekat Kampus 2 PNUP
                </span>
                <a
                  href={settings.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-xs font-semibold text-[#111315] hover:border-[#C85A32]"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {settings.ratingLabel}
                </a>
              </div>

              <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-[#111315] sm:text-5xl">
                {settings.heroTitle.split(" ").map((word, i) => (
                  <Fragment key={i}>
                    <span className="word-mask">
                      <span
                        className="word"
                        style={{ "--i": i } as CSSProperties}
                      >
                        {word}
                      </span>
                    </span>{" "}
                  </Fragment>
                ))}
              </h1>

              <p className="hero-fade mt-5 max-w-xl text-base leading-relaxed text-[#525866] sm:text-lg [--d:650ms]">
                {settings.heroDescription}
              </p>

              <div className="hero-fade mt-7 flex flex-wrap items-center gap-3 [--d:750ms]">
                <a
                  href="#katalog"
                  className="btn-tactile inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#C85A32] px-6 py-3 text-sm font-semibold text-white hover:bg-[#B24B26]"
                >
                  Lihat Daftar Kamar
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href={waGeneralLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tactile inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-black/[0.12] bg-white px-5 py-3 text-sm font-semibold text-[#111315] hover:border-black/30"
                >
                  <Phone className="h-4 w-4 text-emerald-600" />
                  Hubungi Pengelola
                </a>
              </div>

              {/* Real Google Maps Review Spotlight (Salma Amma) */}
              <div className="hero-fade mt-8 rounded-2xl border border-black/[0.08] bg-white p-5 [--d:850ms]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                    ))}
                    <span className="ml-1.5 text-xs font-bold text-[#111315]">
                      Ulasan Penghuni di Google Maps
                    </span>
                  </div>
                  <Quote className="h-4 w-4 text-[#C85A32]/60" />
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#111315]">
                  &ldquo;{settings.reviewQuote}&rdquo;
                </p>
                <div className="mt-3 flex items-center justify-between text-xs text-[#525866]">
                  <span className="font-semibold text-[#111315]">
                    &mdash; {settings.reviewAuthor}
                  </span>
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#C85A32] hover:underline"
                  >
                    Lihat di Google Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>

            {/* Asymmetric Real Photo Mosaic */}
            <div className="grid grid-cols-12 gap-3 lg:col-span-6">
              <div className="hero-tile relative col-span-7 overflow-hidden rounded-2xl border border-black/[0.08] bg-white [--d:150ms]">
                <img
                  src="/images/rooms/kamar-utama.jpg"
                  alt="Interior Kamar Ibba Kos Makassar"
                  data-parallax="7"
                  className="h-full min-h-[340px] w-full object-cover sm:min-h-[420px]"
                />
                <div className="absolute bottom-3 left-3 rounded-xl bg-[#111315]/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                  Interior Kamar Asli
                </div>
              </div>

              <div className="col-span-5 flex flex-col gap-3">
                <div className="hero-tile relative flex-1 overflow-hidden rounded-2xl border border-black/[0.08] bg-white [--d:350ms]">
                  <img
                    src="/images/rooms/kamar-depan.jpg"
                    alt="Tampak Depan Kamar & Token Listrik"
                    data-parallax="4"
                    className="h-full min-h-[164px] w-full object-cover sm:min-h-[204px]"
                  />
                  <div className="absolute bottom-2.5 left-2.5 rounded-lg bg-[#111315]/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                    Teras &amp; Token Mandiri
                  </div>
                </div>
                <div className="hero-tile relative flex-1 overflow-hidden rounded-2xl border border-black/[0.08] bg-white [--d:500ms]">
                  <img
                    src="/images/rooms/kamar-mandi.jpg"
                    alt="Kamar Mandi Dalam Bersih Ibba Kos"
                    data-parallax="10"
                    className="h-full min-h-[164px] w-full object-cover sm:min-h-[204px]"
                  />
                  <div className="absolute bottom-2.5 left-2.5 rounded-lg bg-[#111315]/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                    Kamar Mandi Dalam
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Menyusuri kamar: foto berganti mengikuti scroll */}
        <RoomWalkthrough />

        {/* Room Catalog */}
        <PublicCatalog rooms={rooms} />

        {/* Location Map & Facilities Section */}
        <section
          id="lokasi"
          className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Map & Address */}
            <div className="overflow-hidden rounded-3xl border border-black/[0.08] bg-white lg:col-span-7">
              <div className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
                      Lokasi Ibba Kos
                    </p>
                    <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#111315]">
                      {settings.locationTitle}
                    </h2>
                    <p className="mt-1 text-sm text-[#525866]">
                      {settings.address}
                    </p>
                  </div>
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#111315] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#C85A32]" />
                    Buka Google Maps
                  </a>
                </div>
              </div>
              <div className="h-64 w-full border-t border-black/[0.06] bg-[#F2F3F5] sm:h-72">
                <iframe
                  title="Peta Lokasi Ibba Kos Makassar"
                  src="https://maps.google.com/maps?q=-5.1429847,119.5225232&z=16&output=embed"
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>

            {/* Standard Facilities & Rules */}
            <div className="flex flex-col justify-between rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-7 lg:col-span-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
                  Fasilitas &amp; Aturan Kos
                </p>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#111315]">
                  Khusus wanita, dekat Kampus 2 Politeknik Negeri Ujung Pandang.
                </h2>

                <div className="mt-5 space-y-3">
                  {[
                    {
                      icon: Car,
                      title: "Halaman Parkir Luas & CCTV",
                      desc: "Area parkir luas dan terpantau CCTV untuk keamanan kendaraan penghuni.",
                    },
                    {
                      icon: Trash2,
                      title: "Area Jemur Gabung & Sampah Gratis",
                      desc: "Tersedia area jemur bersama yang rapi serta layanan angkut sampah gratis.",
                    },
                    {
                      icon: Zap,
                      title: "Fasilitas Seragam di Semua 10 Kamar",
                      desc: "Kamar mandi dalam, kasur & bantal, lemari 2 pintu + cermin, WiFi, dan token listrik pribadi.",
                    },
                    {
                      icon: Clock,
                      title: "Jam Berkunjung Sampai Pukul 22.00 WITA",
                      desc: "Demi kenyamanan dan keamanan penghuni khusus wanita, jam berkunjung dibatasi hingga pukul 10 malam.",
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="rounded-xl border border-black/[0.06] bg-[#FAFAFA] p-3.5"
                      >
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-[#C85A32]" />
                          <h3 className="text-sm font-bold text-[#111315]">
                            {item.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#525866]">
                          {item.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-black/[0.06] bg-[#FAFAFA] p-4 text-xs text-[#525866]">
                Penghuni terdaftar dapat masuk ke{" "}
                <Link
                  href="/login"
                  className="font-bold text-[#C85A32] hover:underline"
                >
                  Portal Penghuni
                </Link>{" "}
                untuk memantau masa sewa, unggah bukti transfer, dan lapor perbaikan.
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-black/[0.08] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-sm text-[#525866] sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-bold text-[#111315]">{settings.brandName}</span> &mdash; {settings.footerAddress}
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="font-medium hover:text-[#111315]">
              Portal Penghuni &amp; Pengelola
            </Link>
            <a
              href={waGeneralLink}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#C85A32] hover:underline"
            >
              WhatsApp Pengelola
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
