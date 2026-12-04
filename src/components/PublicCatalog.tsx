"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { MapPin, ArrowUpRight, Sparkles, CheckCircle2, Lock } from "lucide-react";
import { formatRupiah, parseJsonArray } from "@/lib/format";

export interface PublicRoom {
  id: string;
  roomNumber: string;
  type: string;
  floor: number;
  priceMonthly: number;
  status: string;
  facilities: string;
  description: string;
  images: string;
}

export default function PublicCatalog({ rooms }: { rooms: PublicRoom[] }) {
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedType, setSelectedType] = useState("Semua");

  const roomTypes = useMemo(() => {
    const types = Array.from(new Set(rooms.map((r) => r.type)));
    return ["Semua", ...types];
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (onlyAvailable && r.status !== "kosong") return false;
      if (selectedType !== "Semua" && r.type !== selectedType) return false;
      return true;
    });
  }, [rooms, onlyAvailable, selectedType]);

  const availableCount = rooms.filter((r) => r.status === "kosong").length;

  return (
    <section id="katalog" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="flex flex-col gap-6 border-b border-black/[0.08] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
            Ketersediaan Real-Time
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#111315] sm:text-3xl">
            Daftar Kamar Ibba Kos
          </h2>
          <p className="mt-1.5 text-sm text-[#525866]">
            Menampilkan {filteredRooms.length} dari {rooms.length} unit ({availableCount} kamar siap huni saat ini).
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setOnlyAvailable((v) => !v)}
            className={`btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${
              onlyAvailable
                ? "border-[#15803D] bg-[#15803D] text-white"
                : "border-black/[0.1] bg-white text-[#111315] hover:border-black/25"
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            Hanya Kamar Kosong
          </button>

          <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-black/[0.08] bg-white p-1">
            {roomTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={`btn-tactile min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold sm:text-sm ${
                  selectedType === type
                    ? "bg-[#111315] text-white"
                    : "text-[#525866] hover:text-[#111315]"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Room Grid */}
      {filteredRooms.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-black/[0.08] bg-white p-12 text-center">
          <p className="text-base font-semibold text-[#111315]">
            Tidak ada kamar yang sesuai filter saat ini.
          </p>
          <p className="mt-1 text-sm text-[#525866]">
            Coba tampilkan semua status atau pilih tipe kamar lain.
          </p>
          <button
            type="button"
            onClick={() => {
              setOnlyAvailable(false);
              setSelectedType("Semua");
            }}
            className="btn-tactile mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#C85A32] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRooms.map((room) => {
            const images = parseJsonArray(room.images);
            const facilities = parseJsonArray(room.facilities);
            const isAvailable = room.status === "kosong";

            return (
              <Link
                key={room.id}
                href={`/kamar/${room.id}`}
                className="card-interactive group flex flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-white"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F2F3F5]">
                  <img
                    src={images[0] || "/images/rooms/kamar-utama.jpg"}
                    alt={`Kamar ${room.roomNumber} ${room.type}`}
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
                        isAvailable
                          ? "bg-emerald-600 text-white"
                          : "bg-[#111315]/80 text-white backdrop-blur-sm"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isAvailable ? "bg-emerald-200" : "bg-slate-400"
                        }`}
                      />
                      {isAvailable ? "Tersedia" : "Terisi"}
                    </span>
                    <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-[#111315] backdrop-blur-sm">
                      Lantai {room.floor}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
                        {room.type}
                      </span>
                      <h3 className="mt-0.5 text-lg font-bold text-[#111315]">
                        Kamar {room.roomNumber}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="font-mono-num text-base font-bold text-[#111315]">
                        {formatRupiah(room.priceMonthly)}
                      </p>
                      <p className="text-xs text-[#525866]">/ bulan</p>
                    </div>
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#525866]">
                    {room.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {facilities.slice(0, 3).map((fac) => (
                      <span
                        key={fac}
                        className="rounded-lg border border-black/[0.06] bg-[#FAFAFA] px-2.5 py-1 text-xs font-medium text-[#111315]"
                      >
                        {fac}
                      </span>
                    ))}
                    {facilities.length > 3 && (
                      <span className="rounded-lg bg-[#FAFAFA] px-2.5 py-1 text-xs font-medium text-[#525866]">
                        +{facilities.length - 3} lainnya
                      </span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-black/[0.06] pt-4 text-sm font-semibold text-[#111315]">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#525866]">
                      <MapPin className="h-3.5 w-3.5 text-[#C85A32]" />
                      BTP / Moncongloe, Makassar
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#C85A32] transition-transform duration-150 group-hover:translate-x-0.5">
                      {isAvailable ? "Lihat & Pesan" : "Lihat Detail"}
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
