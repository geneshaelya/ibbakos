"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Plus, Download, Loader2, Wallet } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { formatDate, formatRupiah } from "@/lib/format";
import { compressImageIfNeeded } from "@/lib/image-compress";

interface FinanceReport {
  start: string;
  end: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  payments: Array<{
    id: string;
    amount: number;
    verifiedAt: string;
    senderName: string;
    invoice: {
      periodLabel: string;
      contract: {
        room: { roomNumber: string };
        tenant: { fullName: string };
      };
    };
  }>;
  expenses: Array<{
    id: string;
    date: string;
    category: string;
    description: string;
    amount: number;
    receiptUrl: string;
  }>;
}

export default function AdminFinancePage() {
  const router = useRouter();
  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split("T")[0];
  const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toISOString()
    .split("T")[0];

  const [start, setStart] = useState(defaultStart);
  const [end, setEnd] = useState(defaultEnd);
  const [report, setReport] = useState<FinanceReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterError, setFilterError] = useState("");

  // Expense Modal
  const [expOpen, setExpOpen] = useState(false);
  const [expDate, setExpDate] = useState(now.toISOString().split("T")[0]);
  const [expCategory, setExpCategory] = useState("Listrik");
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expFile, setExpFile] = useState<File | null>(null);
  const [expSaving, setExpSaving] = useState(false);
  const [expError, setExpError] = useState("");

  const loadReport = useCallback(
    (s = start, e = end) => {
      setFilterError("");
      if (new Date(e) < new Date(s)) {
        setFilterError("Tanggal akhir harus >= tanggal awal.");
        return;
      }
      fetch(`/api/admin/finance?start=${s}&end=${e}`)
        .then((r) => {
          if (r.status === 401) {
            router.replace("/login");
            return null;
          }
          return r.json();
        })
        .then((d) => {
          if (d?.error) setFilterError(d.error);
          else if (d) setReport(d);
        })
        .finally(() => setLoading(false));
    },
    [router, start, end]
  );

  useEffect(() => {
    loadReport(start, end);
  }, [loadReport, start, end]);

  async function handleSaveExpense(e: React.FormEvent) {
    e.preventDefault();
    setExpError("");
    if (!expFile) {
      setExpError("Unggah foto nota/bukti pengeluaran terlebih dahulu.");
      return;
    }
    setExpSaving(true);
    try {
      const compressed = await compressImageIfNeeded(expFile);
      const fd = new FormData();
      fd.append("file", compressed);
      fd.append("kind", "image");
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok) {
        setExpError(upData.error || "Gagal mengunggah nota.");
        setExpSaving(false);
        return;
      }

      const res = await fetch("/api/admin/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: expDate,
          category: expCategory,
          description: expDesc,
          amount: Number(expAmount),
          receiptUrl: upData.url,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExpError(data.error || "Gagal menyimpan pengeluaran.");
      } else {
        setExpOpen(false);
        setExpDesc("");
        setExpAmount("");
        setExpFile(null);
        loadReport(start, end);
      }
    } finally {
      setExpSaving(false);
    }
  }

  function exportCsv() {
    if (!report) return;
    const rows = [
      ["Tipe", "Tanggal", "Kategori / Kamar", "Keterangan", "Nominal (Rp)"],
      ...report.payments.map((p) => [
        "Pemasukan",
        formatDate(p.verifiedAt),
        `Kamar ${p.invoice.contract.room.roomNumber}`,
        `${p.invoice.contract.tenant.fullName} - ${p.invoice.periodLabel}`,
        String(p.amount),
      ]),
      ...report.expenses.map((ex) => [
        "Pengeluaran",
        formatDate(ex.date),
        ex.category,
        ex.description,
        String(-ex.amount),
      ]),
      [],
      ["Total Pemasukan", "", "", "", String(report.totalIncome)],
      ["Total Pengeluaran", "", "", "", String(report.totalExpense)],
      ["Selisih Bersih", "", "", "", String(report.netBalance)],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = `laporan-keuangan-ibba-kos-${report.start}-sd-${report.end}.csv`;
    link.click();
  }

  if (loading || !report) {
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
              Pengeluaran &amp; Laporan Keuangan
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Catat pengeluaran rutin kos dan pantau rekap laba bersih per periode.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-black/[0.12] bg-white px-4 py-2 text-sm font-semibold text-[#111315]"
            >
              <Download className="h-4 w-4" />
              Ekspor CSV
            </button>
            <button
              type="button"
              onClick={() => setExpOpen(true)}
              className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B24B26]"
            >
              <Plus className="h-4 w-4" />
              Catat Pengeluaran
            </button>
          </div>
        </div>

        {/* Date Range Filter */}
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-black/[0.08] bg-white p-4">
          <div>
            <label className="block text-xs font-semibold text-[#525866]">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="mt-1 min-h-[40px] rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#525866]">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="mt-1 min-h-[40px] rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
            />
          </div>
          {filterError && (
            <p className="text-xs font-semibold text-red-600">{filterError}</p>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
              Total Pemasukan Terverifikasi
            </p>
            <p className="mt-2 font-mono-num text-2xl font-extrabold text-emerald-700">
              {formatRupiah(report.totalIncome)}
            </p>
          </div>
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
              Total Pengeluaran
            </p>
            <p className="mt-2 font-mono-num text-2xl font-extrabold text-red-600">
              {formatRupiah(report.totalExpense)}
            </p>
          </div>
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Selisih Bersih (Laba/Rugi)
              </p>
              <Wallet className="h-4 w-4 text-[#C85A32]" />
            </div>
            <p
              className={`mt-2 font-mono-num text-2xl font-extrabold ${
                report.netBalance >= 0 ? "text-[#111315]" : "text-red-600"
              }`}
            >
              {formatRupiah(report.netBalance)}
            </p>
          </div>
        </div>

        {/* Tables */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <h2 className="text-base font-bold text-[#111315]">
              Rincian Pemasukan ({report.payments.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {report.payments.length === 0 ? (
                <p className="text-sm text-[#525866]">
                  Tidak ada pemasukan pada periode ini.
                </p>
              ) : (
                report.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#FAFAFA] px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#111315]">
                        {p.invoice.contract.tenant.fullName} (Kamar{" "}
                        {p.invoice.contract.room.roomNumber})
                      </p>
                      <p className="text-xs text-[#525866]">
                        {p.invoice.periodLabel} &bull; {formatDate(p.verifiedAt)}
                      </p>
                    </div>
                    <span className="font-mono-num font-bold text-emerald-700">
                      +{formatRupiah(p.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <h2 className="text-base font-bold text-[#111315]">
              Rincian Pengeluaran ({report.expenses.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {report.expenses.length === 0 ? (
                <p className="text-sm text-[#525866]">
                  Tidak ada pengeluaran pada periode ini.
                </p>
              ) : (
                report.expenses.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#FAFAFA] px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#111315]">
                        {ex.category}: {ex.description}
                      </p>
                      <p className="text-xs text-[#525866]">
                        {formatDate(ex.date)} &bull;{" "}
                        <a
                          href={ex.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#C85A32] hover:underline"
                        >
                          Lihat Nota
                        </a>
                      </p>
                    </div>
                    <span className="font-mono-num font-bold text-red-600">
                      -{formatRupiah(ex.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Expense Modal */}
      {expOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Catat Pengeluaran Kos
            </h2>
            <form onSubmit={handleSaveExpense} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    Kategori
                  </label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                  >
                    <option value="Listrik">Listrik</option>
                    <option value="Air">Air</option>
                    <option value="Internet">Internet / WiFi</option>
                    <option value="Perbaikan">Perbaikan</option>
                    <option value="Kebersihan">Kebersihan</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm font-mono-num"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">
                  Deskripsi Pengeluaran
                </label>
                <input
                  type="text"
                  required
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Misal: Token listrik lantai 2"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">
                  Foto Bukti Nota (Maks 5 MB)
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) => setExpFile(e.target.files?.[0] || null)}
                  className="mt-1.5 block w-full text-xs text-[#525866] file:mr-3 file:min-h-[38px] file:rounded-xl file:border-0 file:bg-[#111315] file:px-4 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              {expError && (
                <div className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
                  {expError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExpOpen(false)}
                  className="min-h-[42px] rounded-xl border border-black/[0.1] px-4 text-sm font-semibold text-[#525866]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={expSaving}
                  className="btn-tactile min-h-[42px] rounded-xl bg-[#C85A32] px-5 text-sm font-semibold text-white"
                >
                  {expSaving ? "Menyimpan..." : "Simpan Pengeluaran"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
