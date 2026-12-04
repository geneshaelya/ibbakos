"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { FileText, Plus, Loader2, XCircle } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { formatDate, formatRupiah, INVOICE_STATUS_META } from "@/lib/format";

interface ContractRow {
  id: string;
  startDate: string;
  endDate: string;
  contractPrice: number;
  billingPeriod: string;
  status: string;
  room: { id: string; roomNumber: string; type: string };
  tenant: { id: string; fullName: string; phone: string };
  invoices: Array<{
    id: string;
    periodLabel: string;
    amount: number;
    remainingAmount: number;
    status: string;
  }>;
}

export default function AdminContractsPage() {
  const router = useRouter();
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [rooms, setRooms] = useState<
    Array<{ id: string; roomNumber: string; type: string; priceMonthly: number; status: string }>
  >([]);
  const [tenants, setTenants] = useState<Array<{ id: string; fullName: string }>>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState("");
  const [contractPrice, setContractPrice] = useState("");
  const [billingPeriod, setBillingPeriod] = useState("bulanan");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(() => {
    Promise.all([
      fetch("/api/admin/contracts").then((r) => {
        if (r.status === 401) {
          router.replace("/login");
          return null;
        }
        return r.json();
      }),
      fetch("/api/admin/rooms").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/tenants").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([cData, rData, tData]) => {
        if (cData?.contracts) setContracts(cData.contracts);
        if (rData?.rooms) {
          setRooms(rData.rooms.filter((rm: { status: string }) => rm.status === "kosong"));
        }
        if (tData?.tenants) setTenants(tData.tenants);
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreate() {
    const firstRoom = rooms[0];
    setRoomId(firstRoom?.id || "");
    setContractPrice(firstRoom ? String(firstRoom.priceMonthly) : "");
    setTenantId(tenants[0]?.id || "");
    const next6M = new Date();
    next6M.setMonth(next6M.getMonth() + 6);
    setEndDate(next6M.toISOString().split("T")[0]);
    setError("");
    setModalOpen(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId,
          tenantId,
          startDate,
          endDate,
          contractPrice: Number(contractPrice),
          billingPeriod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat kontrak.");
      } else {
        setModalOpen(false);
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleEndContract(id: string) {
    if (
      !confirm(
        "Akhiri kontrak ini sekarang? Kamar akan kembali Kosong dan akun login penghuni dinonaktifkan."
      )
    )
      return;
    const res = await fetch(`/api/admin/contracts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "end" }),
    });
    if (res.ok) loadData();
  }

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
              Kontrak Sewa &amp; Tagihan Otomatis
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Tagihan periode terbentuk otomatis untuk setiap kontrak aktif.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B24B26]"
          >
            <Plus className="h-4 w-4" />
            Buat Kontrak Baru
          </button>
        </div>

        <div className="space-y-4">
          {contracts.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-black/[0.08] bg-white p-5"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-black/[0.06] pb-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText className="h-4 w-4 text-[#C85A32]" />
                    <span className="text-base font-extrabold text-[#111315]">
                      Kamar {c.room.roomNumber} &mdash; {c.tenant.fullName}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        c.status === "aktif"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {c.status === "aktif" ? "Aktif" : "Berakhir"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#525866]">
                    {formatDate(c.startDate)} s.d. {formatDate(c.endDate)} &bull;{" "}
                    <span className="font-mono-num font-semibold text-[#111315]">
                      {formatRupiah(c.contractPrice)}
                    </span>{" "}
                    / {c.billingPeriod}
                  </p>
                </div>

                {c.status === "aktif" && (
                  <button
                    type="button"
                    onClick={() => handleEndContract(c.id)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Akhiri Kontrak
                  </button>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {c.invoices.map((inv) => {
                  const meta =
                    INVOICE_STATUS_META[inv.status] ||
                    INVOICE_STATUS_META.belum_dibayar;
                  return (
                    <div
                      key={inv.id}
                      className={`rounded-xl border px-3 py-1.5 text-xs ${meta.bg} ${meta.text} ${meta.border}`}
                    >
                      <span className="font-bold">{inv.periodLabel}:</span>{" "}
                      {meta.label}
                      {inv.status !== "lunas" &&
                        ` (${formatRupiah(inv.remainingAmount)})`}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Buat Kontrak Sewa Baru
            </h2>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold">
                  Kamar Kosong
                </label>
                <select
                  required
                  value={roomId}
                  onChange={(e) => {
                    setRoomId(e.target.value);
                    const rm = rooms.find((r) => r.id === e.target.value);
                    if (rm) setContractPrice(String(rm.priceMonthly));
                  }}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                >
                  {rooms.length === 0 && (
                    <option value="">Tidak ada kamar kosong</option>
                  )}
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      Kamar {r.roomNumber} ({r.type})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold">Penghuni</label>
                <select
                  required
                  value={tenantId}
                  onChange={(e) => setTenantId(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    Tanggal Berakhir
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">
                    Harga Kontrak (Rp)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={contractPrice}
                    onChange={(e) => setContractPrice(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    Periode Bayar
                  </label>
                  <select
                    value={billingPeriod}
                    onChange={(e) => setBillingPeriod(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                  >
                    <option value="bulanan">Bulanan</option>
                    <option value="triwulan">Triwulan</option>
                    <option value="tahunan">Tahunan</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-black/[0.1] px-4 text-sm font-semibold text-[#525866]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || rooms.length === 0}
                  className="btn-tactile min-h-[42px] rounded-xl bg-[#C85A32] px-5 text-sm font-semibold text-white"
                >
                  {saving ? "Menyimpan..." : "Aktifkan Kontrak"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
