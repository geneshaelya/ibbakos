"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Wrench, Send, Loader2, CheckCircle2, RefreshCw, Lightbulb } from "lucide-react";
import TenantShell from "@/components/TenantShell";
import { COMPLAINT_STATUS_META, formatDate } from "@/lib/format";
import { compressImageIfNeeded } from "@/lib/image-compress";

interface ComplaintItem {
  id: string;
  type: string;
  title: string;
  category: string;
  description: string;
  photoUrl: string | null;
  status: string;
  adminResponse: string | null;
  createdAt: string;
}

const DAMAGE_CATEGORIES = [
  { value: "AC", label: "AC" },
  { value: "Air/Plumbing", label: "Air / Keran / Pipa" },
  { value: "Listrik", label: "Listrik & Lampu" },
  { value: "Furnitur", label: "Furnitur / Pintu / Kunci" },
  { value: "Internet", label: "WiFi / Internet" },
  { value: "Lainnya", label: "Lainnya" },
];

const SUGGESTION_CATEGORIES = [
  { value: "Fasilitas Umum", label: "Fasilitas Umum" },
  { value: "Kenyamanan Kamar", label: "Kenyamanan Kamar" },
  { value: "Kebersihan", label: "Kebersihan & Kerapian" },
  { value: "Keamanan & Parkir", label: "Keamanan & Parkir" },
  { value: "Layanan Pengelola", label: "Layanan Pengelola" },
  { value: "Lainnya", label: "Lainnya" },
];

export default function TenantComplaintsPage() {
  const router = useRouter();
  const [tenantName, setTenantName] = useState("");
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [reportType, setReportType] = useState<"kerusakan" | "saran">("kerusakan");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("AC");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  function switchType(nextType: "kerusakan" | "saran") {
    setReportType(nextType);
    setCategory(nextType === "kerusakan" ? "AC" : "Fasilitas Umum");
    setError("");
    setSuccessMsg("");
  }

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
          setComplaints(d.complaints || []);
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setError("");
    if (!f) return;

    if (f.size > 5 * 1024 * 1024) {
      setError("Ukuran foto maksimal 5 MB.");
      return;
    }
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(f.type)) {
      setError("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (reportType === "kerusakan" && !file) {
      setError("Lampirkan foto kondisi kerusakan terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      let uploadedUrl: string | null = null;
      if (file) {
        const compressed = await compressImageIfNeeded(file);
        const fd = new FormData();
        fd.append("file", compressed);
        fd.append("kind", "image");

        const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          setError(uploadData.error || "Gagal mengunggah foto.");
          setSubmitting(false);
          return;
        }
        uploadedUrl = uploadData.url;
      }

      const res = await fetch("/api/tenant/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: reportType,
          title,
          category,
          description,
          photoUrl: uploadedUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim.");
        setSubmitting(false);
        return;
      }

      setSuccessMsg(
        reportType === "saran"
          ? "Saran berhasil dikirim! Terima kasih atas masukannya untuk Ibba Kos."
          : "Laporan kerusakan berhasil dikirim! Pengelola akan segera meninjau."
      );
      setTitle("");
      setDescription("");
      setFile(null);
      setPreviewUrl("");
      loadData();
    } catch {
      setError("Koneksi terganggu. Silakan klik Coba Kirim Ulang.");
    } finally {
      setSubmitting(false);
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

  const categories =
    reportType === "saran" ? SUGGESTION_CATEGORIES : DAMAGE_CATEGORIES;

  return (
    <TenantShell tenantName={tenantName}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Lapor & Saran */}
        <div className="rounded-3xl border border-black/[0.08] bg-white p-6 lg:col-span-5">
          {/* Tab Switcher */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-black/[0.08] bg-[#FAFAFA] p-1">
            <button
              type="button"
              onClick={() => switchType("kerusakan")}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                reportType === "kerusakan"
                  ? "bg-[#111315] text-white shadow-sm"
                  : "text-[#525866] hover:text-[#111315]"
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              Lapor Kerusakan
            </button>
            <button
              type="button"
              onClick={() => switchType("saran")}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                reportType === "saran"
                  ? "bg-[#111315] text-white shadow-sm"
                  : "text-[#525866] hover:text-[#111315]"
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              Kirim Saran
            </button>
          </div>

          <div className="mt-5 flex items-center gap-2">
            {reportType === "saran" ? (
              <Lightbulb className="h-5 w-5 text-[#C85A32]" />
            ) : (
              <Wrench className="h-5 w-5 text-[#C85A32]" />
            )}
            <h1 className="text-lg font-extrabold text-[#111315]">
              {reportType === "saran"
                ? "Saran & Masukan Penghuni"
                : "Lapor Kerusakan Fasilitas"}
            </h1>
          </div>
          <p className="mt-1 text-xs text-[#525866]">
            {reportType === "saran"
              ? "Punya ide untuk kenyamanan bersama di Ibba Kos? Sampaikan langsung ke pengelola."
              : "Sertakan foto agar teknisi/pengelola mudah mengidentifikasi masalah."}
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111315]">
                Judul Singkat
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  reportType === "saran"
                    ? "Misal: Tambah jemuran di area belakang"
                    : "Misal: Keran kamar mandi bocor"
                }
                className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111315]">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111315]">
                {reportType === "saran" ? "Detail Saran" : "Deskripsi Kerusakan"}
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  reportType === "saran"
                    ? "Tuliskan saran atau masukan Anda dengan jelas..."
                    : "Jelaskan detail kondisi kerusakan..."
                }
                className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3.5 py-2 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111315]">
                {reportType === "saran"
                  ? "Foto Pendukung (Opsional, Maks 5 MB)"
                  : "Foto Kerusakan (Wajib, Maks 5 MB)"}
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={handleFileChange}
                className="mt-1.5 block w-full text-xs text-[#525866] file:mr-3 file:min-h-[40px] file:rounded-xl file:border-0 file:bg-[#111315] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white"
              />
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Pratinjau foto"
                  className="mt-3 max-h-40 w-full rounded-xl border border-black/[0.08] object-cover"
                />
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-tactile flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B24B26] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim...
                </>
              ) : error ? (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Coba Kirim Ulang
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {reportType === "saran" ? "Kirim Saran" : "Kirim Laporan"}
                </>
              )}
            </button>
          </form>
        </div>

        {/* Riwayat Laporan & Saran */}
        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-lg font-extrabold text-[#111315]">
            Riwayat Laporan &amp; Saran Anda
          </h2>

          {complaints.length === 0 ? (
            <div className="rounded-2xl border border-black/[0.08] bg-white p-8 text-center text-sm text-[#525866]">
              Belum ada laporan kerusakan atau saran yang dikirim.
            </div>
          ) : (
            complaints.map((c) => {
              const meta =
                COMPLAINT_STATUS_META[c.status] || COMPLAINT_STATUS_META.menunggu;
              const isSuggestion = c.type === "saran";
              return (
                <div
                  key={c.id}
                  className="rounded-2xl border border-black/[0.08] bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            isSuggestion
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-slate-100 text-[#111315]"
                          }`}
                        >
                          {isSuggestion ? "Saran" : "Kerusakan"}
                        </span>
                        <span className="text-xs font-semibold text-[#C85A32]">
                          {c.category}
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-[#111315]">
                        {c.title}
                      </h3>
                      <p className="text-xs text-[#525866]">
                        Dikirim {formatDate(c.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-[#525866]">{c.description}</p>

                  {c.adminResponse && (
                    <div className="mt-3 rounded-xl border border-black/[0.06] bg-[#FAFAFA] p-3 text-xs">
                      <span className="font-bold text-[#111315]">
                        Tanggapan Pengelola:
                      </span>{" "}
                      <span className="text-[#525866]">{c.adminResponse}</span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </TenantShell>
  );
}
