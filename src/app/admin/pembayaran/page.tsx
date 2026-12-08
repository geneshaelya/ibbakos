"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  XCircle,
  Loader2,
  Eye,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { formatDate, formatRupiah, INVOICE_STATUS_META } from "@/lib/format";

interface PaymentRow {
  id: string;
  senderName: string;
  transferDate: string;
  amount: number;
  proofUrl: string;
  status: string;
  adminNote: string | null;
  invoice: {
    id: string;
    periodLabel: string;
    amount: number;
    remainingAmount: number;
    contract: {
      room: { roomNumber: string };
      tenant: { fullName: string; phone: string };
    };
  };
}

interface UnpaidInvoiceRow {
  id: string;
  periodLabel: string;
  dueDate: string;
  remainingAmount: number;
  status: string;
  contract: {
    room: { roomNumber: string };
    tenant: { fullName: string; phone: string };
  };
}

export default function AdminPaymentsPage() {
  const router = useRouter();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [unpaidInvoices, setUnpaidInvoices] = useState<UnpaidInvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"antrean" | "tunggakan" | "riwayat">("antrean");

  // Split-view verification modal
  const [selected, setSelected] = useState<PaymentRow | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [verifiedAmount, setVerifiedAmount] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(() => {
    fetch("/api/admin/payments")
      .then((r) => {
        if (r.status === 401) {
          router.replace("/login");
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d) {
          setPayments(d.payments || []);
          setUnpaidInvoices(d.unpaidInvoices || []);
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openVerify(p: PaymentRow) {
    setSelected(p);
    setZoomed(false);
    setVerifiedAmount(String(p.amount));
    setAdminNote("");
    setError("");
  }

  async function handleVerify(decision: "sah" | "kurang" | "ditolak") {
    if (!selected) return;
    setError("");
    if (decision === "ditolak" && !adminNote.trim()) {
      setError("Isi alasan penolakan pada kolom catatan admin.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/payments/${selected.id}/verify`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          verifiedAmount: Number(verifiedAmount),
          adminNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memverifikasi pembayaran.");
      } else {
        setSelected(null);
        loadData();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const queue = payments.filter((p) => p.status === "menunggu_verifikasi");
  const history = payments.filter((p) => p.status !== "menunggu_verifikasi");

  if (loading) {
    return (
      <AdminShell>
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#C85A32]" />
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111315]">
              Verifikasi Pembayaran
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Periksa bukti transfer penghuni dan tentukan status pelunasan tagihan.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-black/[0.08] bg-white p-1">
            <button
              type="button"
              onClick={() => setTab("antrean")}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold ${
                tab === "antrean"
                  ? "bg-[#111315] text-white"
                  : "text-[#525866]"
              }`}
            >
              Antrean ({queue.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("tunggakan")}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold ${
                tab === "tunggakan"
                  ? "bg-[#111315] text-white"
                  : "text-[#525866]"
              }`}
            >
              Belum Lunas ({unpaidInvoices.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("riwayat")}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold ${
                tab === "riwayat"
                  ? "bg-[#111315] text-white"
                  : "text-[#525866]"
              }`}
            >
              Riwayat ({history.length})
            </button>
          </div>
        </div>

        {tab === "antrean" && (
          <div className="space-y-3">
            {queue.length === 0 ? (
              <div className="rounded-2xl border border-black/[0.08] bg-white p-8 text-center text-sm text-[#525866]">
                Tidak ada bukti transfer yang menunggu verifikasi.
              </div>
            ) : (
              queue.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-black/[0.08] bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        Menunggu Verifikasi
                      </span>
                      <span className="text-xs font-semibold text-[#525866]">
                        Kamar {p.invoice.contract.room.roomNumber}
                      </span>
                    </div>
                    <p className="mt-2 text-base font-bold text-[#111315]">
                      {p.invoice.contract.tenant.fullName} &mdash;{" "}
                      {p.invoice.periodLabel}
                    </p>
                    <p className="text-xs text-[#525866]">
                      Pengirim: {p.senderName} &bull; Tgl Transfer:{" "}
                      {formatDate(p.transferDate)} &bull; Nominal:{" "}
                      <span className="font-mono-num font-bold text-[#111315]">
                        {formatRupiah(p.amount)}
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openVerify(p)}
                    className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B24B26]"
                  >
                    <Eye className="h-4 w-4" />
                    Periksa &amp; Verifikasi
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "tunggakan" && (
          <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/[0.08] bg-[#FAFAFA] text-xs font-semibold uppercase tracking-wider text-[#525866]">
                <tr>
                  <th className="px-5 py-3">Penghuni &amp; Kamar</th>
                  <th className="px-5 py-3">Periode</th>
                  <th className="px-5 py-3">Jatuh Tempo</th>
                  <th className="px-5 py-3">Sisa Tagihan</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {unpaidInvoices.map((inv) => {
                  const meta =
                    INVOICE_STATUS_META[inv.status] ||
                    INVOICE_STATUS_META.belum_dibayar;
                  return (
                    <tr key={inv.id}>
                      <td className="px-5 py-3.5 font-semibold text-[#111315]">
                        {inv.contract.tenant.fullName} (Kamar{" "}
                        {inv.contract.room.roomNumber})
                      </td>
                      <td className="px-5 py-3.5 text-[#525866]">
                        {inv.periodLabel}
                      </td>
                      <td className="px-5 py-3.5 text-[#525866]">
                        {formatDate(inv.dueDate)}
                      </td>
                      <td className="px-5 py-3.5 font-mono-num font-bold text-[#111315]">
                        {formatRupiah(inv.remainingAmount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === "riwayat" && (
          <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/[0.08] bg-[#FAFAFA] text-xs font-semibold uppercase tracking-wider text-[#525866]">
                <tr>
                  <th className="px-5 py-3">Penghuni</th>
                  <th className="px-5 py-3">Periode</th>
                  <th className="px-5 py-3">Nominal</th>
                  <th className="px-5 py-3">Hasil</th>
                  <th className="px-5 py-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {history.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3.5 font-semibold">
                      {p.invoice.contract.tenant.fullName} (Kamar{" "}
                      {p.invoice.contract.room.roomNumber})
                    </td>
                    <td className="px-5 py-3.5 text-[#525866]">
                      {p.invoice.periodLabel}
                    </td>
                    <td className="px-5 py-3.5 font-mono-num font-semibold">
                      {formatRupiah(p.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          p.status === "sah"
                            ? "bg-emerald-100 text-emerald-800"
                            : p.status === "kurang"
                            ? "bg-orange-100 text-orange-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#525866]">
                      {p.adminNote || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Split-View Verification Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="animate-modal-enter grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl bg-white md:grid-cols-2">
            {/* Left: Proof Image/PDF (zoomable) */}
            <div className="relative flex flex-col items-center justify-center overflow-auto bg-[#111315] p-4">
              {selected.proofUrl.endsWith(".pdf") ||
              selected.proofUrl.startsWith("data:application/pdf") ? (
                <a
                  href={selected.proofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#111315]"
                >
                  Buka File PDF Bukti Transfer
                </a>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setZoomed((z) => !z)}
                    className="btn-tactile absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#111315] shadow-sm backdrop-blur-sm"
                  >
                    {zoomed ? (
                      <>
                        <ZoomOut className="h-3.5 w-3.5" /> Reset Zoom
                      </>
                    ) : (
                      <>
                        <ZoomIn className="h-3.5 w-3.5" /> Perbesar (Zoom)
                      </>
                    )}
                  </button>
                  <img
                    src={selected.proofUrl}
                    alt="Bukti Transfer"
                    onClick={() => setZoomed((z) => !z)}
                    className={`cursor-zoom-in rounded-xl object-contain transition-transform duration-200 ${
                      zoomed
                        ? "max-h-none w-[160%] max-w-none cursor-zoom-out"
                        : "max-h-[70vh] w-full"
                    }`}
                  />
                </>
              )}
            </div>

            {/* Right: Details & 3 Action Buttons */}
            <div className="flex flex-col justify-between overflow-y-auto p-6">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[#111315]">
                    Verifikasi Bukti Transfer
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#525866] hover:bg-black/5"
                  >
                    Tutup
                  </button>
                </div>

                <div className="mt-4 space-y-2 rounded-2xl border border-black/[0.08] bg-[#FAFAFA] p-4 text-xs">
                  <p>
                    <span className="text-[#525866]">Penghuni:</span>{" "}
                    <strong className="text-[#111315]">
                      {selected.invoice.contract.tenant.fullName} (Kamar{" "}
                      {selected.invoice.contract.room.roomNumber})
                    </strong>
                  </p>
                  <p>
                    <span className="text-[#525866]">Tagihan:</span>{" "}
                    <strong>{selected.invoice.periodLabel}</strong>
                  </p>
                  <p>
                    <span className="text-[#525866]">Sisa Tagihan:</span>{" "}
                    <strong className="font-mono-num">
                      {formatRupiah(selected.invoice.remainingAmount)}
                    </strong>
                  </p>
                  <p>
                    <span className="text-[#525866]">Pengirim:</span>{" "}
                    <strong>{selected.senderName}</strong> (
                    {formatDate(selected.transferDate)})
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#111315]">
                      Nominal Masuk Aktual (Rp)
                    </label>
                    <input
                      type="number"
                      value={verifiedAmount}
                      onChange={(e) => setVerifiedAmount(e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111315]">
                      Catatan Admin (Wajib jika ditolak)
                    </label>
                    <textarea
                      rows={2}
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Misal: Dana masuk sesuai, atau Foto buram/tidak terbaca"
                      className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] p-3 text-sm"
                    />
                  </div>
                </div>

                {error && (
                  <div className="mt-3 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-2.5 border-t border-black/[0.06] pt-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleVerify("sah")}
                  className="btn-tactile flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Terima Lunas (Sah &amp; Sesuai)
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleVerify("kurang")}
                    className="btn-tactile flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 text-xs font-semibold text-white hover:bg-amber-600"
                  >
                    <AlertCircle className="h-4 w-4" />
                    Catat Kurang Bayar
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleVerify("ditolak")}
                    className="btn-tactile flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <XCircle className="h-4 w-4" />
                    Tolak Bukti
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
