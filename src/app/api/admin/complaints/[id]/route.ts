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
    const status = String(body.status || "");
    const adminResponse = body.adminResponse ? String(body.adminResponse).trim() : null;

    if (!["menunggu", "sedang_diproses", "selesai"].includes(status)) {
      return NextResponse.json({ error: "Status pengaduan tidak valid." }, { status: 400 });
    }

    const updated = await prisma.complaint.update({
      where: { id },
      data: {
        status,
        adminResponse,
      },
    });

    return NextResponse.json({ ok: true, complaint: updated });
  } catch (err) {
    console.error("Update complaint error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui pengaduan." },
      { status: 500 }
    );
  }
}
