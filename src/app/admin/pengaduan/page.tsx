"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { COMPLAINT_STATUS_META, formatDate } from "@/lib/format";

interface ComplaintRow {
  id: string;
  type: string;
  title: string;
  category: string;
  description: string;
  photoUrl: string | null;
  status: string;
  adminResponse: string | null;
  createdAt: string;
  room: { roomNumber: string; type: string };
  tenant: { fullName: string; phone: string };
}

export default function AdminComplaintsPage() {
  const router = useRouter();
  const [complaints, setComplaints] = useState<ComplaintRow[]>([]);
  const [filterStatus, setFilterStatus] = useState("semua");
  const [filterType, setFilterType] = useState("semua");
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<ComplaintRow | null>(null);
  const [status, setStatus] = useState("sedang_diproses");
  const [response, setResponse] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(() => {
    fetch("/api/admin/complaints")
      .then((r) => {
        if (r.status === 401) {
          router.replace("/login");
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d?.complaints) setComplaints(d.complaints);
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openHandle(c: ComplaintRow) {
    setSelected(c);
    setStatus(c.status === "menunggu" ? "sedang_diproses" : c.status);
    setResponse(c.adminResponse || "");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/complaints/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminResponse: response }),
      });
      if (res.ok) {
        setSelected(null);
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  const filtered = complaints.filter((c) => {
    if (filterStatus !== "semua" && c.status !== filterStatus) return false;
    if (filterType !== "semua" && (c.type || "kerusakan") !== filterType)
      return false;
    return true;
  });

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
              Aduan Kerusakan &amp; Saran Penghuni
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Tinjau laporan kerusakan fasilitas dan saran dari penghuni, lalu beri tanggapan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap rounded-xl border border-black/[0.08] bg-white p-1">
              {[
                { id: "semua", label: "Semua Tipe" },
                { id: "kerusakan", label: "Kerusakan" },
                { id: "saran", label: "Saran" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterType(t.id)}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                    filterType === t.id
                      ? "bg-[#C85A32] text-white"
                      : "text-[#525866]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap rounded-xl border border-black/[0.08] bg-white p-1">
              {[
                { id: "semua", label: "Semua" },
                { id: "menunggu", label: "Menunggu" },
                { id: "sedang_diproses", label: "Diproses" },
                { id: "selesai", label: "Selesai" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterStatus(f.id)}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                    filterStatus === f.id
                      ? "bg-[#111315] text-white"
                      : "text-[#525866]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((c) => {
            const meta =
              COMPLAINT_STATUS_META[c.status] || COMPLAINT_STATUS_META.menunggu;
            const isSuggestion = c.type === "saran";
            return (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            isSuggestion
                              ? "border border-amber-200 bg-amber-50 text-amber-800"
                              : "bg-slate-100 text-[#111315]"
                          }`}
                        >
                          {isSuggestion ? "Saran" : "Kerusakan"}
                        </span>
                        <span className="text-xs font-bold text-[#C85A32]">
                          Kamar {c.room.roomNumber} &bull; {c.category}
                        </span>
                      </div>
                      <h2 className="mt-1 text-base font-bold text-[#111315]">
                        {c.title}
                      </h2>
                      <p className="text-xs text-[#525866]">
                        {c.tenant.fullName} &bull; {formatDate(c.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-[#525866]">{c.description}</p>

                  {c.adminResponse && (
                    <div className="mt-3 rounded-xl bg-[#FAFAFA] p-3 text-xs text-[#525866]">
                      <strong className="text-[#111315]">Tanggapan:</strong>{" "}
                      {c.adminResponse}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3">
                  {c.photoUrl ? (
                    <a
                      href={c.photoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#C85A32] hover:underline"
                    >
                      Lihat Foto Penuh
                    </a>
                  ) : (
                    <span className="text-xs text-[#525866]">Tanpa foto</span>
                  )}
                  <button
                    type="button"
                    onClick={() => openHandle(c)}
                    className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#111315] px-3.5 text-xs font-semibold text-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Tindak Lanjuti
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Tindak Lanjut: {selected.title}
            </h2>
            <p className="text-xs text-[#525866]">
              Kamar {selected.room.roomNumber} &bull; {selected.tenant.fullName}
            </p>

            {selected.photoUrl && (
              <img
                src={selected.photoUrl}
                alt="Foto Lampiran"
                className="mt-4 max-h-52 w-full rounded-2xl border border-black/[0.08] bg-[#FAFAFA] object-contain"
              />
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold">
                  Status Penanganan
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm"
                >
                  <option value="menunggu">Menunggu</option>
                  <option value="sedang_diproses">Sedang Diproses</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold">
                  Tanggapan / Catatan untuk Penghuni
                </label>
                <textarea
                  rows={3}
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  placeholder="Misal: Teknisi AC akan datang besok jam 10.00 WIB"
                  className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="min-h-[42px] rounded-xl border border-black/[0.1] px-4 text-sm font-semibold text-[#525866]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-tactile min-h-[42px] rounded-xl bg-[#C85A32] px-5 text-sm font-semibold text-white"
                >
                  {saving ? "Menyimpan..." : "Simpan Status"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
