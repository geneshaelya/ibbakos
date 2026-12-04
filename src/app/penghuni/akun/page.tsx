"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, CheckCircle2, KeyRound } from "lucide-react";
import TenantShell from "@/components/TenantShell";

export default function TenantAccountPage() {
  const router = useRouter();
  const [tenantName, setTenantName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
        if (d) {
          setTenantName(d.tenant?.fullName || "");
          setUsername(d.user?.username || "");
          setEmail(d.user?.email || "");
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const res = await fetch("/api/auth/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email: email || null,
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan perubahan akun.");
      } else {
        setSuccess("Profil dan kredensial akun berhasil diperbarui!");
        setCurrentPassword("");
        setNewPassword("");
      }
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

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
      <div className="mx-auto max-w-xl rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-[#C85A32]" />
          <h1 className="text-xl font-extrabold text-[#111315]">
            Pengaturan Akun Penghuni
          </h1>
        </div>
        <p className="mt-1 text-xs text-[#525866]">
          Ubah username, email, atau password awal dari pengelola agar lebih mudah diingat dan aman.
        </p>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#111315]">
              Username
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111315]">
              Email (Opsional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
            />
          </div>

          <div className="border-t border-black/[0.06] pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#525866]">
              Ganti Password (Opsional)
            </p>
            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Password Saat Ini
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Wajib diisi jika ingin mengganti password"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Password Baru (Minimal 6 karakter)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kosongkan jika tidak ingin mengganti"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn-tactile flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#111315] px-5 py-2.5 text-sm font-semibold text-white hover:bg-black disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </form>
      </div>
    </TenantShell>
  );
}
