import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const roomId = String(body.roomId || "");
    const name = String(body.name || "").trim();
    const whatsapp = String(body.whatsapp || "").trim();
    const moveInDate = String(body.moveInDate || "");
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!roomId || !name || !whatsapp || !moveInDate) {
      return NextResponse.json(
        { error: "Nama, nomor WhatsApp, kamar, dan tanggal rencana masuk wajib diisi." },
        { status: 400 }
      );
    }

    const cleanedWa = whatsapp.replace(/[^0-9+]/g, "");
    if (cleanedWa.length < 9) {
      return NextResponse.json(
        { error: "Nomor WhatsApp tidak valid." },
        { status: 400 }
      );
    }

    const room = await prisma.room.findUnique({ where: { id: roomId } });
    if (!room || room.status !== "kosong") {
      return NextResponse.json(
        { error: "Kamar tidak ditemukan atau sudah dihuni." },
        { status: 400 }
      );
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        roomId,
        name,
        whatsapp: cleanedWa,
        moveInDate: new Date(moveInDate),
        notes,
        status: "baru",
      },
    });

    return NextResponse.json({ ok: true, id: inquiry.id }, { status: 201 });
  } catch (err) {
    console.error("Inquiry error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim pengajuan sewa." },
      { status: 500 }
    );
  }
}
