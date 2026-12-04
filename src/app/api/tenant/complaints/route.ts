import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const user = await requireTenant();
    if (!user || !user.tenant) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const type = body.type === "saran" ? "saran" : "kerusakan";
    const title = String(body.title || "").trim();
    const category = String(body.category || "").trim();
    const description = String(body.description || "").trim();
    const photoUrlRaw = String(body.photoUrl || "").trim();
    const photoUrl = photoUrlRaw ? photoUrlRaw : null;

    if (!title || !category || !description) {
      return NextResponse.json(
        { error: "Judul, kategori, dan deskripsi wajib diisi." },
        { status: 400 }
      );
    }

    if (type === "kerusakan" && !photoUrl) {
      return NextResponse.json(
        { error: "Foto kondisi kerusakan wajib dilampirkan." },
        { status: 400 }
      );
    }

    const activeContract = await prisma.contract.findFirst({
      where: { tenantId: user.tenant.id, status: "aktif" },
    });

    if (!activeContract) {
      return NextResponse.json(
        { error: "Anda tidak memiliki kontrak kamar aktif." },
        { status: 400 }
      );
    }

    const complaint = await prisma.complaint.create({
      data: {
        tenantId: user.tenant.id,
        roomId: activeContract.roomId,
        type,
        title,
        category,
        description,
        photoUrl,
        status: "menunggu",
      },
    });

    return NextResponse.json({ ok: true, complaint }, { status: 201 });
  } catch (err) {
    console.error("Create complaint error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim laporan kerusakan." },
      { status: 500 }
    );
  }
}
