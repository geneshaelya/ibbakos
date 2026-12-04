import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const roomNumber = String(body.roomNumber || "").trim();
    const type = String(body.type || "").trim();
    const floor = Number(body.floor || 1);
    const priceMonthly = Number(body.priceMonthly);
    const facilities = Array.isArray(body.facilities)
      ? body.facilities.map(String)
      : String(body.facilities || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
    const description = String(body.description || "").trim();

    if (!roomNumber || !type || !priceMonthly || priceMonthly <= 0) {
      return NextResponse.json(
        { error: "Nomor kamar, tipe, dan harga sewa (> 0) wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await prisma.room.findFirst({
      where: { roomNumber, NOT: { id } },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Nomor kamar ${roomNumber} sudah dipakai kamar lain.` },
        { status: 409 }
      );
    }

    const updated = await prisma.room.update({
      where: { id },
      data: {
        roomNumber,
        type,
        floor,
        priceMonthly: Math.round(priceMonthly),
        facilities: JSON.stringify(facilities),
        description,
        ...(Array.isArray(body.images) && body.images.length > 0
          ? { images: JSON.stringify(body.images.map(String)) }
          : {}),
      },
    });

    return NextResponse.json({ ok: true, room: updated });
  } catch (err) {
    console.error("Update room error:", err);
    return NextResponse.json({ error: "Gagal mengubah kamar." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const room = await prisma.room.findUnique({
      where: { id },
      include: { contracts: { where: { status: "aktif" } } },
    });

    if (!room) {
      return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });
    }

    // ADM-01 & Edge Case 3: Reject deletion if occupied or has active contract
    if (room.status === "dihuni" || room.contracts.length > 0) {
      return NextResponse.json(
        {
          error:
            "Kamar sedang dihuni atau memiliki kontrak aktif. Akhiri/pindahkan kontrak terlebih dahulu.",
        },
        { status: 409 }
      );
    }

    await prisma.room.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete room error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus kamar (mungkin masih terkait riwayat kontrak)." },
      { status: 500 }
    );
  }
}
