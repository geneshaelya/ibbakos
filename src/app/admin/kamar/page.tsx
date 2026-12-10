"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, BedDouble, Upload, X } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { formatRupiah, parseJsonArray } from "@/lib/format";
import { compressImageIfNeeded } from "@/lib/image-compress";

interface RoomRow {
  id: string;
  roomNumber: string;
  type: string;
  floor: number;
  priceMonthly: number;
  status: string;
  facilities: string;
  description: string;
  images: string;
  contracts: Array<{ tenant: { fullName: string } }>;
}

export default function AdminRoomsPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [roomNumber, setRoomNumber] = useState("");
  const [type, setType] = useState("Standard");
  const [floor, setFloor] = useState("1");
  const [priceMonthly, setPriceMonthly] = useState("1000000");
  const [facilities, setFacilities] = useState(
    "Kamar Mandi Dalam, Kasur & Bantal, Lemari 2 Pintu + Cermin, Jendela Kaca Jungkit, Token Listrik Pribadi, WiFi, Halaman Parkir Luas, CCTV, Area Jemur Gabung, Sampah Gratis"
  );
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>(["/images/rooms/kamar-utama.jpg"]);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [actionAlert, setActionAlert] = useState("");

  const loadRooms = useCallback(() => {
    fetch("/api/admin/rooms")
      .then((r) => {
        if (r.status === 401) {
          router.replace("/login");
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d?.rooms) setRooms(d.rooms);
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  function openCreate() {
    setEditingId(null);
    setRoomNumber("");
    setType("Standard");
    setFloor("1");
    setPriceMonthly("1000000");
    setFacilities(
      "Kamar Mandi Dalam, Kasur & Bantal, Lemari 2 Pintu + Cermin, Jendela Kaca Jungkit, Token Listrik Pribadi, WiFi, Halaman Parkir Luas, CCTV, Area Jemur Gabung, Sampah Gratis"
    );
    setDescription("");
    setImages(["/images/rooms/kamar-utama.jpg"]);
    setError("");
    setModalOpen(true);
  }

  function openEdit(r: RoomRow) {
    setEditingId(r.id);
    setRoomNumber(r.roomNumber);
    setType(r.type);
    setFloor(String(r.floor));
    setPriceMonthly(String(r.priceMonthly));
    setFacilities(parseJsonArray(r.facilities).join(", "));
    setDescription(r.description);
    const parsedImgs = parseJsonArray(r.images);
    setImages(parsedImgs.length > 0 ? parsedImgs : ["/images/rooms/kamar-utama.jpg"]);
    setError("");
    setModalOpen(true);
  }

  async function handleRoomImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploadingImg(true);
    try {
      const compressed = await compressImageIfNeeded(file);
      const fd = new FormData();
      fd.append("file", compressed);
      fd.append("kind", "image");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengunggah foto kamar.");
      } else {
        setImages((prev) => [...prev, data.url]);
      }
    } catch {
      setError("Gagal mengunggah foto kamar.");
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const url = editingId
        ? `/api/admin/rooms/${editingId}`
        : "/api/admin/rooms";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomNumber,
          type,
          floor: Number(floor),
          priceMonthly: Number(priceMonthly),
          facilities,
          description,
          images,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan kamar.");
      } else {
        setModalOpen(false);
        loadRooms();
      }
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(r: RoomRow) {
    setActionAlert("");
    if (!confirm(`Hapus Kamar ${r.roomNumber}?`)) return;
    const res = await fetch(`/api/admin/rooms/${r.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setActionAlert(data.error || "Gagal menghapus kamar.");
    } else {
      loadRooms();
    }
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
              Manajemen Kamar
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Perubahan data kamar otomatis tersinkronisasi ke halaman pengunjung.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B24B26]"
          >
            <Plus className="h-4 w-4" />
            Tambah Kamar
          </button>
        </div>

        {actionAlert && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700">
            {actionAlert}
          </div>
        )}

        <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/[0.08] bg-[#FAFAFA] text-xs font-semibold uppercase tracking-wider text-[#525866]">
              <tr>
                <th className="px-5 py-3.5">Kamar</th>
                <th className="px-5 py-3.5">Tipe &amp; Lantai</th>
                <th className="px-5 py-3.5">Harga / Bln</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Penghuni Saat Ini</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {rooms.map((r) => (
                <tr key={r.id} className="hover:bg-[#FAFAFA]/50">
                  <td className="px-5 py-4 font-bold text-[#111315]">
                    <span className="inline-flex items-center gap-2">
                      <BedDouble className="h-4 w-4 text-[#C85A32]" />
                      {r.roomNumber}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-[#525866]">
                    {r.type} &bull; Lt. {r.floor}
                  </td>
                  <td className="px-5 py-4 font-mono-num font-semibold text-[#111315]">
                    {formatRupiah(r.priceMonthly)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        r.status === "kosong"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-800"
                      }`}
                    >
                      {r.status === "kosong" ? "Kosong" : "Dihuni"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-[#525866]">
                    {r.contracts[0]?.tenant?.fullName || "-"}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="rounded-lg border border-black/[0.1] p-2 text-[#111315] hover:bg-black/5"
                        title="Edit Kamar"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                        title="Hapus Kamar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="animate-modal-enter max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6">
            <h2 className="text-lg font-extrabold text-[#111315]">
              {editingId ? "Edit Data Kamar" : "Tambah Kamar Baru"}
            </h2>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111315]">
                    Nomor Kamar
                  </label>
                  <input
                    type="text"
                    required
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="104"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#111315]">
                    Lantai
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111315]">
                    Tipe Kamar
                  </label>
                  <input
                    type="text"
                    required
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    placeholder="Deluxe AC"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#111315]">
                    Harga Sewa / Bulan (Rp)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={priceMonthly}
                    onChange={(e) => setPriceMonthly(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm font-mono-num outline-none focus:border-[#C85A32] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Fasilitas (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={facilities}
                  onChange={(e) => setFacilities(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] px-3 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Deskripsi Kamar
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FAFAFA] p-3 text-sm outline-none focus:border-[#C85A32] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111315]">
                  Foto Kamar
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {images.map((img, idx) => (
                    <div
                      key={`${img}-${idx}`}
                      className="relative h-16 w-24 overflow-hidden rounded-xl border border-black/[0.1] bg-[#FAFAFA]"
                    >
                      <img
                        src={img}
                        alt={`Foto ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {images.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                  <label className="flex h-16 w-24 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-black/25 bg-[#FAFAFA] text-[11px] font-semibold text-[#525866] hover:border-[#C85A32] hover:text-[#C85A32]">
                    <Upload className="h-4 w-4" />
                    <span>{uploadingImg ? "..." : "Unggah"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleRoomImageUpload}
                      className="hidden"
                      disabled={uploadingImg}
                    />
                  </label>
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
                  disabled={saving}
                  className="btn-tactile min-h-[42px] rounded-xl bg-[#C85A32] px-5 text-sm font-semibold text-white hover:bg-[#B24B26] disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Kamar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
