"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Phone,
  Send,
  Layers,
  Sparkles,
} from "lucide-react";
import { formatRupiah, parseJsonArray } from "@/lib/format";
import type { PublicRoom } from "./PublicCatalog";

export default function RoomDetailClient({
  room,
  waNumber,
}: {
  room: PublicRoom;
  waNumber: string;
}) {
  const images = parseJsonArray(room.images);
  const facilities = parseJsonArray(room.facilities);
  const isAvailable = room.status === "kosong";

  const [activeImage, setActiveImage] = useState(
    images[0] || "/images/rooms/kamar-utama.jpg"
  );
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Halo pengelola Ibba Kos, saya tertarik dengan Kamar ${room.roomNumber} (${room.type} - ${formatRupiah(
      room.priceMonthly
    )}/bulan). Apakah masih tersedia untuk survei?`
  )}`;

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: room.id,
          name,
          whatsapp,
          moveInDate,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Gagal mengirim pengajuan.",
        });
      } else {
        setFeedback({
          type: "success",
          text: "Pengajuan minat sewa berhasil dikirim! Pengelola akan segera menghubungi Anda via WhatsApp.",
        });
        setName("");
        setWhatsapp("");
        setMoveInDate("");
        setNotes("");
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Koneksi terganggu. Silakan coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24 sm:pb-12">
      <header className="sticky top-0 z-30 border-b border-black/[0.08] bg-[#FAFAFA]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#111315] hover:text-[#C85A32]"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Kamar
          </Link>
          <span className="text-sm font-bold text-[#111315]">Ibba Kos</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:pt-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Gallery & Details */}
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white">
              <div className="aspect-[16/10] w-full bg-[#F2F3F5]">
                <img
                  src={activeImage}
                  alt={`Foto Kamar ${room.roomNumber}`}
                  className="h-full w-full object-cover"
                />
              </div>
              {images.length > 1 && (
                <div className="flex gap-3 border-t border-black/[0.06] p-3">
                  {images.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(img)}
                      className={`h-16 w-24 overflow-hidden rounded-xl border-2 transition-all ${
                        activeImage === img
                          ? "border-[#C85A32]"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={img}
                        alt={`Thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-black/[0.08] bg-white p-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    isAvailable
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {isAvailable ? "Tersedia (Siap Huni)" : "Sedang Terisi"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FAFAFA] px-3 py-1 text-xs font-medium text-[#525866]">
                  <Layers className="h-3.5 w-3.5" />
                  Lantai {room.floor}
                </span>
                <span className="rounded-full bg-[#C85A32]/10 px-3 py-1 text-xs font-semibold text-[#C85A32]">
                  {room.type}
                </span>
                <span className="rounded-full bg-[#111315]/5 px-3 py-1 text-xs font-semibold text-[#111315]">
                  Khusus Wanita
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#111315]">
                Kamar {room.roomNumber}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#525866] sm:text-base">
                {room.description}
              </p>

              <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
                <strong>Ketentuan Kos:</strong> Khusus wanita &bull; Dekat Kampus 2 Politeknik Negeri Ujung Pandang &bull; Jam berkunjung tamu maksimal pukul <strong>22.00 WITA (10 malam)</strong>.
              </div>

              <div className="mt-6 border-t border-black/[0.06] pt-6">
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#111315]">
                  <Sparkles className="h-4 w-4 text-[#C85A32]" />
                  Fasilitas Kamar
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {facilities.map((fac) => (
                    <div
                      key={fac}
                      className="flex items-center gap-2.5 rounded-xl border border-black/[0.06] bg-[#FAFAFA] px-3.5 py-2.5 text-sm font-medium text-[#111315]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      {fac}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Pricing, WhatsApp CTA & Inquiry Form */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-black/[0.08] bg-white p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Harga Sewa Bulanan
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-mono-num text-3xl font-extrabold text-[#111315]">
                  {formatRupiah(room.priceMonthly)}
                </span>
                <span className="text-sm text-[#525866]">/ bulan</span>
              </div>
              <p className="mt-2 text-xs text-[#525866]">
                Sudah termasuk WiFi 100 Mbps, air bersih, dan kebersihan area umum.
              </p>

              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Phone className="h-4 w-4" />
                Tanya / Survei via WhatsApp
              </a>
            </div>

            {isAvailable && (
              <div className="rounded-2xl border border-black/[0.08] bg-white p-6">
                <h2 className="text-lg font-bold text-[#111315]">
                  Ajukan Minat Sewa
                </h2>
                <p className="mt-1 text-xs text-[#525866]">
                  Tinggalkan kontak Anda agar pengelola Ibba Kos dapat menghubungi kembali.
                </p>

                <form onSubmit={handleInquirySubmit} className="mt-4 space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#111315]">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm text-[#111315] outline-none focus:border-[#C85A32] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111315]">
                      Nomor WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm text-[#111315] outline-none focus:border-[#C85A32] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111315]">
                      Rencana Tanggal Masuk
                    </label>
                    <input
                      type="date"
                      required
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm text-[#111315] outline-none focus:border-[#C85A32] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111315]">
                      Catatan (Opsional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Misal: Rencana survei Sabtu pagi"
                      className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm text-[#111315] outline-none focus:border-[#C85A32] focus:bg-white"
                    />
                  </div>

                  {feedback && (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                        feedback.type === "success"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-tactile flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B24B26] disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? "Mengirim..." : "Kirim Pengajuan Minat"}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom WhatsApp Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.08] bg-white/95 p-3 backdrop-blur-md sm:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-[#525866]">
              Kamar {room.roomNumber}
            </p>
            <p className="font-mono-num text-sm font-bold text-[#111315]">
              {formatRupiah(room.priceMonthly)}/bln
            </p>
          </div>
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <Phone className="h-4 w-4" />
            Tanya via WA
          </a>
        </div>
      </div>
    </div>
  );
}
