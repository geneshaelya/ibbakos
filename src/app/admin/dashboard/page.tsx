"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BedDouble,
  Users,
  AlertTriangle,
  Wallet,
  CreditCard,
  Wrench,
  ArrowRight,
  Loader2,
  UserPlus,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { formatRupiah, formatDate } from "@/lib/format";

interface DashboardData {
  roomsKosong: number;
  roomsDihuni: number;
  activeTenants: number;
  unpaidCount: number;
  totalUnpaidAmount: number;
  pendingPaymentsCount: number;
  pendingComplaintsCount: number;
  pendingComplaints: Array<{
    id: string;
    title: string;
    createdAt: string;
    room: { roomNumber: string };
    tenant: { fullName: string };
  }>;
  monthIncome: number;
  monthExpense: number;
  newInquiriesCount: number;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [inquiries, setInquiries] = useState<
    Array<{
      id: string;
      name: string;
      whatsapp: string;
      moveInDate: string;
      status: string;
      room: { roomNumber: string };
    }>
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/dashboard").then((r) => {
        if (r.status === 401) {
          router.replace("/login");
          return null;
        }
        return r.json();
      }),
      fetch("/api/admin/inquiries").then((r) => (r.ok ? r.json() : { inquiries: [] })),
    ])
      .then(([dash, inq]) => {
        if (dash) setData(dash);
        if (inq?.inquiries) setInquiries(inq.inquiries);
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function updateInquiryStatus(id: string, status: string) {
    const res = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setInquiries((prev) =>
        prev.map((inq) => (inq.id === id ? { ...inq, status } : inq))
      );
    }
  }

  if (loading || !data) {
    return (
      <AdminShell>
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#C85A32]" />
        </div>
      </AdminShell>
    );
  }

  const netMonth = data.monthIncome - data.monthExpense;

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111315]">
            Dashboard Real-Time
          </h1>
          <p className="mt-1 text-sm text-[#525866]">
            Ringkasan operasional Sistem Informasi Manajemen Ibba Kos hari ini.
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#525866]">
              Status Kamar
              <BedDouble className="h-4 w-4 text-[#C85A32]" />
            </div>
            <p className="mt-3 font-mono-num text-2xl font-extrabold text-[#111315]">
              {data.roomsDihuni} Dihuni / {data.roomsKosong} Kosong
            </p>
            <Link
              href="/admin/kamar"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32] hover:underline"
            >
              Kelola Kamar <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#525866]">
              Penghuni Aktif
              <Users className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-3 font-mono-num text-2xl font-extrabold text-[#111315]">
              {data.activeTenants} Orang
            </p>
            <Link
              href="/admin/penghuni"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32] hover:underline"
            >
              Data Penghuni &amp; Akun <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#525866]">
              Piutang / Belum Bayar
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-3 font-mono-num text-2xl font-extrabold text-[#111315]">
              {formatRupiah(data.totalUnpaidAmount)}
            </p>
            <p className="mt-1 text-xs text-[#525866]">
              {data.unpaidCount} tagihan belum lunas
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#525866]">
              Kas Bulan Berjalan
              <Wallet className="h-4 w-4 text-[#111315]" />
            </div>
            <p
              className={`mt-3 font-mono-num text-2xl font-extrabold ${
                netMonth >= 0 ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {formatRupiah(netMonth)}
            </p>
            <p className="mt-1 font-mono-num text-xs text-[#525866]">
              Masuk {formatRupiah(data.monthIncome)} &bull; Keluar{" "}
              {formatRupiah(data.monthExpense)}
            </p>
          </div>
        </div>

        {/* Priority Action Strip */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Link
            href="/admin/pembayaran"
            className="card-interactive flex items-center justify-between rounded-2xl border border-black/[0.08] bg-white p-5"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <CreditCard className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#111315]">
                  Antrean Verifikasi Pembayaran
                </p>
                <p className="text-xs text-[#525866]">
                  {data.pendingPaymentsCount} bukti transfer menunggu diperiksa
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-[#525866]" />
          </Link>

          <Link
            href="/admin/pengaduan"
            className="card-interactive flex items-center justify-between rounded-2xl border border-black/[0.08] bg-white p-5"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C85A32]/15 text-[#C85A32]">
                <Wrench className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#111315]">
                  Laporan Kerusakan Baru
                </p>
                <p className="text-xs text-[#525866]">
                  {data.pendingComplaintsCount} aduan berstatus Menunggu
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-[#525866]" />
          </Link>
        </div>

        {/* Bottom Two-Column: Pending Complaints & Visitor Inquiries */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#111315]">
                Aduan Menunggu Tindak Lanjut
              </h2>
              <Link
                href="/admin/pengaduan"
                className="text-xs font-semibold text-[#C85A32] hover:underline"
              >
                Lihat Semua
              </Link>
            </div>
            {data.pendingComplaints.length === 0 ? (
              <p className="mt-4 text-sm text-[#525866]">
                Tidak ada aduan kerusakan baru.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {data.pendingComplaints.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#FAFAFA] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#111315]">
                        {c.title}
                      </p>
                      <p className="text-xs text-[#525866]">
                        Kamar {c.room.roomNumber} &bull; {c.tenant.fullName}
                      </p>
                    </div>
                    <span className="text-xs text-[#525866]">
                      {formatDate(c.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#111315]">
                <UserPlus className="h-4 w-4 text-[#C85A32]" />
                Pengajuan Minat Sewa (Publik)
              </h2>
            </div>
            {inquiries.length === 0 ? (
              <p className="mt-4 text-sm text-[#525866]">
                Belum ada pengajuan minat sewa dari pengunjung.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {inquiries.slice(0, 5).map((inq) => (
                  <div
                    key={inq.id}
                    className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#FAFAFA] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#111315]">
                        {inq.name} &mdash; Kamar {inq.room.roomNumber}
                      </p>
                      <p className="text-xs text-[#525866]">
                        WA: {inq.whatsapp} &bull; Masuk:{" "}
                        {formatDate(inq.moveInDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={inq.status}
                        onChange={(e) => updateInquiryStatus(inq.id, e.target.value)}
                        className="rounded-lg border border-black/[0.1] bg-white px-2 py-1 text-xs font-semibold text-[#111315]"
                      >
                        <option value="baru">Baru</option>
                        <option value="dihubungi">Dihubungi</option>
                        <option value="selesai">Selesai</option>
                      </select>
                      <a
                        href={`https://wa.me/${inq.whatsapp.replace(/^0/, "62")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        Chat WA
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
