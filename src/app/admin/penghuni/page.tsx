"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  UserPlus,
  KeyRound,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { formatDate } from "@/lib/format";

interface TenantRow {
  id: string;
  fullName: string;
  phone: string;
  nik: string | null;
  emergencyContact: string | null;
  user: {
    id: string;
    username: string;
    email: string | null;
    isActive: boolean;
    portalToken: string | null;
  } | null;
  contracts: Array<{
    id: string;
    status: string;
    endDate: string;
    room: { id: string; roomNumber: string; type: string };
  }>;
}

interface RoomOption {
  id: string;
  roomNumber: string;
  type: string;
  priceMonthly: number;
  status: string;
}

export default function AdminTenantsPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [emptyRooms, setEmptyRooms] = useState<RoomOption[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Add Tenant Modal
  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [nik, setNik] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [roomId, setRoomId] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState("");
  const [contractPrice, setContractPrice] = useState("");
  const [billingPeriod, setBillingPeriod] = useState("bulanan");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Account Control Modal (AUTH-02)
  const [accTenant, setAccTenant] = useState<TenantRow | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [accSaving, setAccSaving] = useState(false);
  const [accMsg, setAccMsg] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = useCallback(
    (q = "") => {
      Promise.all([
        fetch(`/api/admin/tenants?q=${encodeURIComponent(q)}`).then((r) => {
          if (r.status === 401) {
            router.replace("/login");
            return null;
          }
          return r.json();
        }),
        fetch("/api/admin/rooms").then((r) => (r.ok ? r.json() : null)),
      ])
        .then(([tData, rData]) => {
          if (tData?.tenants) setTenants(tData.tenants);
          if (rData?.rooms) {
            setEmptyRooms(
              rData.rooms.filter((rm: RoomOption) => rm.status === "kosong")
            );
          }
        })
        .finally(() => setLoading(false));
    },
    [router]
  );

  useEffect(() => {
    loadData(search);
  }, [loadData, search]);

  function openAddModal() {
    setFullName("");
    setPhone("");
    setNik("");
    setEmergencyContact("");
    const firstEmpty = emptyRooms[0];
    setRoomId(firstEmpty?.id || "");
    setContractPrice(firstEmpty ? String(firstEmpty.priceMonthly) : "");
    setUsername("");
    setPassword("");
    const next6M = new Date();
    next6M.setMonth(next6M.getMonth() + 6);
    setEndDate(next6M.toISOString().split("T")[0]);
    setFormError("");
    setAddOpen(true);
  }

  function handleRoomSelect(id: string) {
    setRoomId(id);
    const rm = emptyRooms.find((r) => r.id === id);
    if (rm) setContractPrice(String(rm.priceMonthly));
  }

  async function handleCreateTenant(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          nik,
          emergencyContact,
          roomId: roomId || undefined,
          username,
          password,
          startDate,
          endDate,
          contractPrice: Number(contractPrice),
          billingPeriod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Gagal menambah penghuni.");
      } else {
        setAddOpen(false);
        loadData(search);
      }
    } catch {
      setFormError("Gagal menghubungi server.");
    } finally {
      setSaving(false);
    }
  }

  function openAccountModal(t: TenantRow) {
    setAccTenant(t);
    setEditUsername(t.user?.username || "");
    setResetPassword("");
    setEditActive(t.user?.isActive ?? true);
    setAccMsg("");
  }

  async function handleSaveAccount(regenerateToken = false) {
    if (!accTenant) return;
    setAccSaving(true);
    setAccMsg("");
    try {
      const res = await fetch(`/api/admin/tenants/${accTenant.id}/account`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: editUsername,
          newPassword: resetPassword || undefined,
          isActive: editActive,
          regenerateToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAccMsg(data.error || "Gagal memperbarui akun.");
      } else {
        setAccMsg("Akun penghuni berhasil diperbarui.");
        setResetPassword("");
        loadData(search);
        setAccTenant((prev) =>
          prev && prev.user
            ? {
                ...prev,
                user: {
                  ...prev.user,
                  username: data.account.username,
                  isActive: data.account.isActive,
                  portalToken: data.account.portalToken,
                },
              }
            : prev
        );
      }
    } finally {
      setAccSaving(false);
    }
  }

  function copyPortalLink(tenantId: string, token: string) {
    const url = `${window.location.origin}/portal/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedId(tenantId);
    setTimeout(() => setCopiedId(null), 2000);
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
              Data Penghuni &amp; Kontrol Akun
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Kelola identitas penghuni, hubungkan ke kamar kosong, dan atur akses login portal.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B24B26]"
          >
            <UserPlus className="h-4 w-4" />
            Tambah Penghuni
          </button>
        </div>

        {/* Instant Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525866]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama penghuni, HP, atau nomor kamar..."
            className="min-h-[44px] w-full rounded-xl border border-black/[0.1] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#C85A32]"
          />
        </div>

        <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/[0.08] bg-[#FAFAFA] text-xs font-semibold uppercase tracking-wider text-[#525866]">
              <tr>
                <th className="px-5 py-3.5">Penghuni</th>
                <th className="px-5 py-3.5">Kamar &amp; Kontrak</th>
                <th className="px-5 py-3.5">Akun Login</th>
                <th className="px-5 py-3.5">Tautan Token Cepat</th>
                <th className="px-5 py-3.5 text-right">Akses Akun</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {tenants.map((t) => {
                const activeContract = t.contracts.find(
                  (c) => c.status === "aktif"
                );
                return (
                  <tr key={t.id} className="hover:bg-[#FAFAFA]/50">
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#111315]">{t.fullName}</p>
                      <p className="text-xs text-[#525866]">{t.phone}</p>
                    </td>
                    <td className="px-5 py-4">
                      {activeContract ? (
                        <div>
                          <span className="font-semibold text-[#111315]">
                            Kamar {activeContract.room.roomNumber}
                          </span>
                          <p className="text-xs text-[#525866]">
                            s.d. {formatDate(activeContract.endDate)}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-[#525866]">
                          Tidak ada kontrak aktif
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {t.user ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-xs font-semibold text-[#111315]">
                            @{t.user.username}
                          </span>
                          {t.user.isActive ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <ShieldCheck className="h-3 w-3" /> Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                              <ShieldOff className="h-3 w-3" /> Nonaktif
                            </span>
                          )}
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {t.user?.portalToken && t.user.isActive ? (
                        <button
                          type="button"
                          onClick={() =>
                            copyPortalLink(t.id, t.user!.portalToken!)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.1] px-2.5 py-1 text-xs font-semibold text-[#111315] hover:bg-black/5"
                        >
                          {copiedId === t.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Salin Link
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="text-xs text-[#525866]">-</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openAccountModal(t)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-3 py-1.5 text-xs font-semibold text-[#111315] hover:border-[#C85A32]"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[#C85A32]" />
                        Kelola Akun
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Tenant + Initial Contract Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Tambah Penghuni Baru
            </h2>
            <form onSubmit={handleCreateTenant} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    No. HP / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    NIK (Opsional)
                  </label>
                  <input
                    type="text"
                    value={nik}
                    onChange={(e) => setNik(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    Kontak Darurat
                  </label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="border-t border-black/[0.06] pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#C85A32]">
                  Kredensial Login Awal Penghuni
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">
                      Password Awal (min 6)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-black/[0.06] pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#525866]">
                  Hubungkan ke Kamar Kosong &amp; Buat Kontrak
                </p>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold">
                      Pilih Kamar Kosong
                    </label>
                    <select
                      value={roomId}
                      onChange={(e) => handleRoomSelect(e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                    >
                      <option value="">-- Simpan Tanpa Kamar Dulu --</option>
                      {emptyRooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          Kamar {r.roomNumber} ({r.type}) - Rp{" "}
                          {r.priceMonthly.toLocaleString("id-ID")}
                        </option>
                      ))}
                    </select>
                  </div>
                  {roomId && (
                    <>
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
                          <option value="triwulan">Triwulan (3 Bulan)</option>
                          <option value="tahunan">Tahunan</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {formError && (
                <div className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="min-h-[42px] rounded-xl border border-black/[0.1] px-4 text-sm font-semibold text-[#525866]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-tactile min-h-[42px] rounded-xl bg-[#C85A32] px-5 text-sm font-semibold text-white"
                >
                  {saving ? "Menyimpan..." : "Simpan Penghuni"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Account Control Modal (AUTH-02) */}
      {accTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Akses Akun Portal: {accTenant.fullName}
            </h2>
            <p className="mt-1 text-xs text-[#525866]">
              Reset username/password jika penghuni lupa atau nonaktifkan akun saat masa sewa berakhir.
            </p>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold">Username</label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">
                  Reset Password Baru (Opsional, min 6 karakter)
                </label>
                <input
                  type="text"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="Kosongkan jika tidak direset"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-black/[0.08] bg-[#FAFAFA] p-3">
                <div>
                  <p className="text-xs font-bold text-[#111315]">
                    Status Akun Login
                  </p>
                  <p className="text-[11px] text-[#525866]">
                    Akun nonaktif langsung ditolak saat login.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditActive((v) => !v)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    editActive
                      ? "bg-emerald-600 text-white"
                      : "bg-red-600 text-white"
                  }`}
                >
                  {editActive ? "Aktif" : "Nonaktif"}
                </button>
              </div>

              {accMsg && (
                <div className="rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                  {accMsg}
                </div>
              )}

              <div className="flex flex-wrap justify-between gap-2 pt-2">
                <button
                  type="button"
                  disabled={accSaving}
                  onClick={() => handleSaveAccount(true)}
                  className="min-h-[40px] rounded-xl border border-black/[0.12] px-3 text-xs font-semibold text-[#111315] hover:bg-black/5"
                >
                  Buat Ulang Token Link
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAccTenant(null)}
                    className="min-h-[40px] rounded-xl border border-black/[0.1] px-4 text-xs font-semibold text-[#525866]"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    disabled={accSaving}
                    onClick={() => handleSaveAccount(false)}
                    className="btn-tactile min-h-[40px] rounded-xl bg-[#111315] px-4 text-xs font-semibold text-white"
                  >
                    {accSaving ? "Menyimpan..." : "Simpan Akun"}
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
