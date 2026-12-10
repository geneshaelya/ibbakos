import { prisma } from "@/lib/prisma";

export interface SiteSettingsData {
  brandName: string;
  brandSubtitle: string;
  heroTitle: string;
  heroDescription: string;
  ratingLabel: string;
  reviewQuote: string;
  reviewAuthor: string;
  locationTitle: string;
  address: string;
  whatsappNumber: string;
  googleMapsUrl: string;
  footerAddress: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  brandName: "Ibba Kos",
  brandSubtitle: "Kos Khusus Wanita • Dekat Kampus 2 PNUP Makassar",
  heroTitle: "Kos khusus wanita yang tenang & dekat Kampus 2 PNUP.",
  heroDescription:
    "Ibba Kos khusus wanita berlokasi di Jl. Nipah 4, Lorong 1 BTP, Moncongloe — dekat Kampus 2 Politeknik Negeri Ujung Pandang. Semua 10 kamar memiliki fasilitas seragam: kamar mandi dalam, kasur, lemari bercermin, halaman parkir luas, CCTV, area jemur bersama, sampah gratis, dan token listrik pribadi.",
  ratingLabel: "4,5 (8 ulasan Google)",
  reviewQuote:
    "Ibba kost nyaman, lingkungan cukup tenang, dan lokasinya strategis. Cocok untuk mahasiswa, serta akses ke kebutuhan sehari-hari cukup mudah. Semoga kebersihan dan fasilitasnya tetap terjaga.",
  reviewAuthor: "Salma Amma",
  locationTitle: "Bumi Tamalanrea Permai (BTP) • Moncongloe",
  address:
    "Jalan Nipah 4, Lorong 1 Jl. Bumi Tamalanrea Permai, Moncongloe, Kota Makassar, Sulawesi Selatan 90562",
  whatsappNumber: process.env.NEXT_PUBLIC_WA_NUMBER || "6281234567890",
  googleMapsUrl:
    "https://www.google.com/maps/place/Ibba+Kost/@-5.1429847,119.5225232,681m/data=!3m1!1e3!4m8!3m7!1s0x2dbee50029d1227d:0x6a7746daa510d41b!8m2!3d-5.1429847!4d119.5225232!9m1!1b1!16s%2Fg%2F11yjlyy9jh",
  footerAddress: "Jl. Nipah 4, Lorong 1 BTP, Moncongloe, Makassar 90562",
};

export const SITE_SETTING_KEYS = Object.keys(
  DEFAULT_SITE_SETTINGS
) as (keyof SiteSettingsData)[];

export async function getSiteSettings(): Promise<SiteSettingsData> {
  try {
    const rows = await prisma.siteSetting.findMany();
    const map: Record<string, string> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return {
      brandName: map.brandName || DEFAULT_SITE_SETTINGS.brandName,
      brandSubtitle: map.brandSubtitle || DEFAULT_SITE_SETTINGS.brandSubtitle,
      heroTitle: map.heroTitle || DEFAULT_SITE_SETTINGS.heroTitle,
      heroDescription:
        map.heroDescription || DEFAULT_SITE_SETTINGS.heroDescription,
      ratingLabel: map.ratingLabel || DEFAULT_SITE_SETTINGS.ratingLabel,
      reviewQuote: map.reviewQuote || DEFAULT_SITE_SETTINGS.reviewQuote,
      reviewAuthor: map.reviewAuthor || DEFAULT_SITE_SETTINGS.reviewAuthor,
      locationTitle: map.locationTitle || DEFAULT_SITE_SETTINGS.locationTitle,
      address: map.address || DEFAULT_SITE_SETTINGS.address,
      whatsappNumber:
        map.whatsappNumber || DEFAULT_SITE_SETTINGS.whatsappNumber,
      googleMapsUrl: map.googleMapsUrl || DEFAULT_SITE_SETTINGS.googleMapsUrl,
      footerAddress: map.footerAddress || DEFAULT_SITE_SETTINGS.footerAddress,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
