"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Receipt,
  Wrench,
  ArrowRight,
  Loader2,
} from "lucide-react";
import TenantShell from "@/components/TenantShell";
import {
  formatDate,
  formatRemainingDuration,
  formatRupiah,
  parseJsonArray,
  INVOICE_STATUS_META,
} from "@/lib/format";

interface TenantDashboardData {
  tenant: { id: string; fullName: string; phone: string };
  activeContract: {
    id: string;
    startDate: string;
    endDate: string;
    contractPrice: number;
    billingPeriod: string;
    room: {
      roomNumber: string;
      type: string;
      floor: number;
      facilities: string;
      images: string;
    };
  } | null;
  invoices: Array<{
    id: string;
    periodLabel: string;
    dueDate: string;
    amount: number;
    remainingAmount: number;
    status: string;
  }>;
  complaints: Array<{
    id: string;
    title: string;
    status: string;
    createdAt: string;
  }>;
}

export default function TenantDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<TenantDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/tenant/dashboard")
      .then((res) => {
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        return res.json();
      })
      .then((d) => {
        if (d) setData(d);
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading || !data) {
    return (
      <TenantShell>
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#C85A32]" />
        </div>
      </TenantShell>
    );
  }

  const contract = data.activeContract;
  const remaining = contract ? formatRemainingDuration(contract.endDate) : null;
  const facilities = contract ? parseJsonArray(contract.room.facilities) : [];
  const activeInvoices = data.invoices.filter((i) => i.status !== "lunas");
  const openComplaints = data.complaints.filter((c) => c.status !== "selesai");

  return (
    <TenantShell tenantName={data.tenant.fullName}>
      <div className="space-y-6">
        {contract && remaining ? (
          <div className="rounded-3xl border border-black/[0.08] bg-white p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <span className="inline-flex items-center rounded-full bg-[#C85A32]/10 px-3 py-1 text-xs font-semibold text-[#C85A32]">
                  {contract.room.type} &bull; Lantai {contract.room.floor}
                </span>
                <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#111315] sm:text-3xl">
                  Kamar {contract.room.roomNumber}
                </h1>
                <p className="mt-1 text-sm text-[#525866]">
                  Sewa {contract.billingPeriod}:{" "}
                  <span className="font-mono-num font-bold text-[#111315]">
                    {formatRupiah(contract.contractPrice)}
                  </span>
                </p>
              </div>

              <div
                className={`rounded-2xl border px-4 py-3 ${
                  remaining.isExpiringSoon
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                  <CalendarClock className="h-4 w-4" />
                  Sisa Masa Sewa
                </div>
                <p className="mt-1 text-lg font-extrabold">{remaining.label}</p>
                <p className="mt-0.5 text-xs opacity-80">
                  {formatDate(contract.startDate)} &ndash;{" "}
                  {formatDate(contract.endDate)}
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-black/[0.06] pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Fasilitas Kamar Anda
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {facilities.map((fac) => (
                  <span
                    key={fac}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.06] bg-[#FAFAFA] px-3 py-1.5 text-xs font-medium text-[#111315]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {fac}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
            <h1 className="text-lg font-bold">Tidak Ada Kontrak Aktif</h1>
            <p className="mt-1 text-sm">
              Saat ini Anda tidak memiliki kontrak kamar aktif. Hubungi pengelola jika Anda masih memiliki tagihan tertunggak.
            </p>
          </div>
        )}

        {/* Quick Summary Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#111315]">
                <Receipt className="h-4 w-4 text-[#C85A32]" />
                Tagihan Aktif
              </div>
              <Link
                href="/penghuni/pembayaran"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32] hover:underline"
              >
                Kelola
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {activeInvoices.length === 0 ? (
              <p className="mt-4 text-sm text-emerald-700 font-medium">
                Semua tagihan Anda sudah lunas. Terima kasih!
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {activeInvoices.slice(0, 3).map((inv) => {
                  const meta =
                    INVOICE_STATUS_META[inv.status] ||
                    INVOICE_STATUS_META.belum_dibayar;
                  return (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#FAFAFA] px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#111315]">
                          {inv.periodLabel}
                        </p>
                        <p className="font-mono-num text-xs text-[#525866]">
                          Sisa: {formatRupiah(inv.remainingAmount)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#111315]">
                <Wrench className="h-4 w-4 text-[#C85A32]" />
                Laporan Kerusakan
              </div>
              <Link
                href="/penghuni/pengaduan"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32] hover:underline"
              >
                Buat Laporan
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {openComplaints.length === 0 ? (
              <p className="mt-4 text-sm text-[#525866]">
                Tidak ada laporan kerusakan yang sedang berjalan.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {openComplaints.slice(0, 3).map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#FAFAFA] px-3.5 py-2.5"
                  >
                    <p className="truncate text-sm font-semibold text-[#111315]">
                      {c.title}
                    </p>
                    <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      {c.status === "sedang_diproses" ? "Diproses" : "Menunggu"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </TenantShell>
  );
}
