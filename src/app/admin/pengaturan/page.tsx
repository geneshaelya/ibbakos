"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, CheckCircle2, Globe } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import type { SiteSettingsData } from "@/lib/site-settings";

export default function AdminSettingsPage() {
  const router = useRouter();
  const [form, setForm] = useState<SiteSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => {
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        return res.json();
      })
      .then((d) => {
        if (d?.settings) setForm(d.settings);
      })
      .finally(() => setLoading(false));
  }, [router]);

  function updateField(key: keyof SiteSettingsData, value: string) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSavedMsg("");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setSavedMsg("");
    setError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan pengaturan.");
        return;
      }
      setForm(data.settings);
      setSavedMsg("Pengaturan website berhasil disimpan dan langsung aktif di beranda.");
    } catch {
      setError("Koneksi terganggu. Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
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
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111315]">
              Pengaturan Website
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Edit teks beranda, kontak WhatsApp, ulasan sorotan, dan alamat kos tanpa menyentuh kode.
            </p>
          </div>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-tactile inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-black/[0.1] bg-white px-4 text-xs font-semibold text-[#111315]"
          >
            <Globe className="h-4 w-4 text-[#C85A32]" />
            Pratinjau Beranda
          </a>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Identitas & Kontak */}
          <section className="rounded-2xl border border-black/[0.08] bg-white p-6">
            <h2 className="text-base font-extrabold text-[#111315]">
              Identitas &amp; Kontak
            </h2>
            <p className="mt-0.5 text-xs text-[#525866]">
              Informasi utama yang muncul di navbar, tombol WhatsApp, dan footer.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Nama Kos
                </label>
                <input
                  type="text"
                  required
                  value={form.brandName}
                  onChange={(e) => updateField("brandName", e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Subjudul Area (Navbar)
                </label>
                <input
                  type="text"
                  required
                  value={form.brandSubtitle}
                  onChange={(e) => updateField("brandSubtitle", e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Nomor WhatsApp Pengelola (format 628...)
                </label>
                <input
                  type="text"
                  required
                  value={form.whatsappNumber}
                  onChange={(e) => updateField("whatsappNumber", e.target.value)}
                  placeholder="6281234567890"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm font-mono-num outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Label Rating Google
                </label>
                <input
                  type="text"
                  required
                  value={form.ratingLabel}
                  onChange={(e) => updateField("ratingLabel", e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
            </div>
          </section>

          {/* Hero & Ulasan */}
          <section className="rounded-2xl border border-black/[0.08] bg-white p-6">
            <h2 className="text-base font-extrabold text-[#111315]">
              Konten Hero &amp; Ulasan Sorotan
            </h2>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Judul Utama Beranda
                </label>
                <input
                  type="text"
                  required
                  value={form.heroTitle}
                  onChange={(e) => updateField("heroTitle", e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Deskripsi Singkat Hero
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.heroDescription}
                  onChange={(e) => updateField("heroDescription", e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] p-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#111315]">
                    Kutipan Ulasan Penghuni
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.reviewQuote}
                    onChange={(e) => updateField("reviewQuote", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] p-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#111315]">
                    Nama Pengulas
                  </label>
                  <input
                    type="text"
                    required
                    value={form.reviewAuthor}
                    onChange={(e) => updateField("reviewAuthor", e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Lokasi & Footer */}
          <section className="rounded-2xl border border-black/[0.08] bg-white p-6">
            <h2 className="text-base font-extrabold text-[#111315]">
              Lokasi &amp; Footer
            </h2>
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#111315]">
                    Judul Seksi Lokasi
                  </label>
                  <input
                    type="text"
                    required
                    value={form.locationTitle}
                    onChange={(e) => updateField("locationTitle", e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#111315]">
                    Teks Alamat Footer
                  </label>
                  <input
                    type="text"
                    required
                    value={form.footerAddress}
                    onChange={(e) => updateField("footerAddress", e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Alamat Lengkap (Seksi Peta)
                </label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  URL Google Maps
                </label>
                <input
                  type="url"
                  required
                  value={form.googleMapsUrl}
                  onChange={(e) => updateField("googleMapsUrl", e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>
            </div>
          </section>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}
          {savedMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {savedMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn-tactile inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#C85A32] px-6 text-sm font-semibold text-white hover:bg-[#B24B26] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Simpan Pengaturan
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
