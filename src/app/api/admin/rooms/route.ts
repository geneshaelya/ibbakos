import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rooms = await prisma.room.findMany({
    orderBy: { roomNumber: "asc" },
    include: {
      contracts: {
        where: { status: "aktif" },
        include: { tenant: { select: { fullName: true, phone: true } } },
      },
    },
  });

  return NextResponse.json({ rooms });
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
    const images = Array.isArray(body.images) && body.images.length > 0
      ? body.images.map(String)
      : ["/images/rooms/kamar-utama.jpg"];

    if (!roomNumber || !type || !priceMonthly || priceMonthly <= 0) {
      return NextResponse.json(
        { error: "Nomor kamar, tipe, dan harga sewa (> 0) wajib diisi." },
        { status: 400 }
      );
    }

    const exists = await prisma.room.findUnique({ where: { roomNumber } });
    if (exists) {
      return NextResponse.json(
        { error: `Nomor kamar ${roomNumber} sudah terdaftar.` },
        { status: 409 }
      );
    }

    const room = await prisma.room.create({
      data: {
        roomNumber,
        type,
        floor,
        priceMonthly: Math.round(priceMonthly),
        status: "kosong",
        facilities: JSON.stringify(facilities),
        description: description || `Kamar ${type} nomor ${roomNumber} di Ibba Kos.`,
        images: JSON.stringify(images),
      },
    });

    return NextResponse.json({ ok: true, room }, { status: 201 });
  } catch (err) {
    console.error("Create room error:", err);
    return NextResponse.json({ error: "Gagal menambah kamar." }, { status: 500 });
  }
}
