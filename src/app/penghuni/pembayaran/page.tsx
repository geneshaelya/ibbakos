"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import TenantShell from "@/components/TenantShell";
import {
  formatDate,
  formatRupiah,
  INVOICE_STATUS_META,
} from "@/lib/format";
import { compressImageIfNeeded } from "@/lib/image-compress";

interface PaymentItem {
  id: string;
  senderName: string;
  transferDate: string;
  amount: number;
  proofUrl: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

interface InvoiceItem {
  id: string;
  periodLabel: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
  status: string;
  payments: PaymentItem[];
  contract: { room: { roomNumber: string } };
}

export default function TenantPaymentsPage() {
  const router = useRouter();
  const [tenantName, setTenantName] = useState("");
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"tagihan" | "riwayat">("tagihan");

  // Upload Modal State
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);
  const [senderName, setSenderName] = useState("");
  const [transferDate, setTransferDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [amount, setAmount] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadData = useCallback(() => {
    fetch("/api/tenant/dashboard")
      .then((res) => {
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        return res.json();
      })
      .then((d) => {
        if (d) {
          setTenantName(d.tenant?.fullName || "");
          setInvoices(d.invoices || []);
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openPayModal(inv: InvoiceItem) {
    setSelectedInvoice(inv);
    setSenderName(tenantName);
    setAmount(String(inv.remainingAmount));
    setTransferDate(new Date().toISOString().split("T")[0]);
    setFile(null);
    setPreviewUrl("");
    setError("");
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setError("");
    if (!f) return;

    if (f.size > 5 * 1024 * 1024) {
      setError("Ukuran file melebihi batas maksimal 5 MB.");
      return;
    }

    const allowed = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
      "application/pdf",
    ];
    if (!allowed.includes(f.type)) {
      setError("Format tidak valid. Gunakan JPG, PNG, WEBP, atau PDF.");
      return;
    }

    setFile(f);
    if (f.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(f));
    } else {
      setPreviewUrl("");
    }
  }

  async function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedInvoice) return;
    setError("");

    if (!file) {
      setError("Pilih file bukti transfer terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      // 1. Compress image client-side (KNF-04) and upload file first (Edge Case 5)
      const uploadFile = await compressImageIfNeeded(file);
      const fd = new FormData();
      fd.append("file", uploadFile);
      fd.append("kind", "proof");

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        setError(uploadData.error || "Gagal mengunggah file bukti transfer.");
        setSubmitting(false);
        return;
      }

      // 2. Submit payment record
      const payRes = await fetch("/api/tenant/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: selectedInvoice.id,
          senderName,
          transferDate,
          amount: Number(amount),
          proofUrl: uploadData.url,
        }),
      });
      const payData = await payRes.json();
      if (!payRes.ok) {
        setError(payData.error || "Gagal mengirim data pembayaran.");
        setSubmitting(false);
        return;
      }

      setSuccessMsg(
        `Bukti transfer untuk ${selectedInvoice.periodLabel} berhasil dikirim dan menunggu verifikasi admin.`
      );
      setSelectedInvoice(null);
      loadData();
    } catch {
      setError("Koneksi terputus saat mengunggah. Klik Coba Kirim Ulang.");
    } finally {
      setSubmitting(false);
    }
  }

  const allPayments = invoices.flatMap((inv) =>
    inv.payments.map((p) => ({ ...p, periodLabel: inv.periodLabel }))
  );

  if (loading) {
    return (
      <TenantShell>
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#C85A32]" />
        </div>
      </TenantShell>
    );
  }

  return (
    <TenantShell tenantName={tenantName}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111315]">
              Tagihan &amp; Pembayaran
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Unggah bukti transfer dan pantau status verifikasi dari pengelola.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-black/[0.08] bg-white p-1">
            <button
              type="button"
              onClick={() => setTab("tagihan")}
              className={`min-h-[38px] rounded-lg px-4 py-1.5 text-sm font-semibold ${
                tab === "tagihan"
                  ? "bg-[#111315] text-white"
                  : "text-[#525866] hover:text-[#111315]"
              }`}
            >
              Daftar Tagihan
            </button>
            <button
              type="button"
              onClick={() => setTab("riwayat")}
              className={`min-h-[38px] rounded-lg px-4 py-1.5 text-sm font-semibold ${
                tab === "riwayat"
                  ? "bg-[#111315] text-white"
                  : "text-[#525866] hover:text-[#111315]"
              }`}
            >
              Riwayat Bayar
            </button>
          </div>
        </div>

        {successMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {successMsg}
          </div>
        )}

        {tab === "tagihan" ? (
          <div className="space-y-4">
            {invoices.length === 0 ? (
              <div className="rounded-2xl border border-black/[0.08] bg-white p-8 text-center text-sm text-[#525866]">
                Belum ada tagihan tercatat.
              </div>
            ) : (
              invoices.map((inv) => {
                const meta =
                  INVOICE_STATUS_META[inv.status] ||
                  INVOICE_STATUS_META.belum_dibayar;
                const canPay =
                  inv.status === "belum_dibayar" || inv.status === "menunggak";
                const lastRejected = inv.payments.find(
                  (p) => p.status === "ditolak"
                );

                return (
                  <div
                    key={inv.id}
                    className="rounded-2xl border border-black/[0.08] bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-[#111315]">
                            {inv.periodLabel}
                          </h2>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#525866]">
                          Kamar {inv.contract.room.roomNumber} &bull; Jatuh tempo{" "}
                          {formatDate(inv.dueDate)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <p className="text-xs text-[#525866]">
                            {inv.status === "lunas"
                              ? "Total Lunas"
                              : "Sisa Tagihan"}
                          </p>
                          <p className="font-mono-num text-lg font-extrabold text-[#111315]">
                            {formatRupiah(
                              inv.status === "lunas"
                                ? inv.amount
                                : inv.remainingAmount
                            )}
                          </p>
                        </div>

                        {canPay && (
                          <button
                            type="button"
                            onClick={() => openPayModal(inv)}
                            className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B24B26]"
                          >
                            <Upload className="h-4 w-4" />
                            Bayar / Unggah Bukti
                          </button>
                        )}
                      </div>
                    </div>

                    {lastRejected && canPay && (
                      <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">
                            Bukti sebelumnya ditolak:
                          </span>{" "}
                          {lastRejected.adminNote || "Silakan unggah ulang bukti yang valid."}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {allPayments.length === 0 ? (
              <div className="rounded-2xl border border-black/[0.08] bg-white p-8 text-center text-sm text-[#525866]">
                Belum ada riwayat unggahan pembayaran.
              </div>
            ) : (
              allPayments.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-black/[0.08] bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-[#111315]">
                      {p.periodLabel} &bull;{" "}
                      <span className="font-mono-num">
                        {formatRupiah(p.amount)}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#525866]">
                      Pengirim: {p.senderName} &bull; Tanggal Transfer:{" "}
                      {formatDate(p.transferDate)}
                    </p>
                    {p.adminNote && (
                      <p className="mt-1 text-xs text-[#525866]">
                        Catatan Admin: {p.adminNote}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <a
                      href={p.proofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#C85A32] hover:underline"
                    >
                      Lihat Bukti
                    </a>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        p.status === "sah"
                          ? "bg-emerald-100 text-emerald-800"
                          : p.status === "kurang"
                          ? "bg-orange-100 text-orange-800"
                          : p.status === "ditolak"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {p.status === "sah"
                        ? "Sah & Lunas"
                        : p.status === "kurang"
                        ? "Kurang Bayar"
                        : p.status === "ditolak"
                        ? "Ditolak"
                        : "Menunggu"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Upload Payment Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
          <div className="animate-modal-enter max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#111315]">
                Unggah Bukti Transfer
              </h2>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="rounded-lg px-2.5 py-1 text-sm font-semibold text-[#525866] hover:bg-black/5"
              >
                Tutup
              </button>
            </div>
            <p className="mt-1 text-xs text-[#525866]">
              Tagihan {selectedInvoice.periodLabel} &bull; Sisa{" "}
              <span className="font-mono-num font-bold text-[#111315]">
                {formatRupiah(selectedInvoice.remainingAmount)}
              </span>
            </p>

            <form onSubmit={handleSubmitPayment} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Nama Pengirim (Sesuai Rekening)
                </label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111315]">
                    Tanggal Transfer
                  </label>
                  <input
                    type="date"
                    required
                    value={transferDate}
                    onChange={(e) => setTransferDate(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 py-2 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#111315]">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 py-2 text-sm font-mono-num outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Foto / PDF Bukti Transfer (Maks 5 MB)
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={handleFileChange}
                  className="mt-1.5 block w-full text-xs text-[#525866] file:mr-3 file:min-h-[40px] file:rounded-xl file:border-0 file:bg-[#111315] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white"
                />
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Pratinjau bukti"
                    className="mt-3 max-h-44 w-full rounded-xl border border-black/[0.08] object-contain bg-[#FAFAFA]"
                  />
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-tactile flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B24B26] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mengunggah...
                  </>
                ) : error ? (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    Coba Kirim Ulang
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4" />
                    Kirim Bukti Pembayaran
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </TenantShell>
  );
}
