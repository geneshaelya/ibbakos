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
    const action = String(body.action || "");

    const contract = await prisma.contract.findUnique({
      where: { id },
      include: { tenant: true },
    });

    if (!contract) {
      return NextResponse.json({ error: "Kontrak tidak ditemukan." }, { status: 404 });
    }

    if (action === "end") {
      await prisma.$transaction(async (tx) => {
        await tx.contract.update({
          where: { id },
          data: { status: "berakhir" },
        });

        await tx.room.update({
          where: { id: contract.roomId },
          data: { status: "kosong" },
        });

        if (contract.tenant.userId) {
          await tx.user.update({
            where: { id: contract.tenant.userId },
            data: { isActive: false, portalToken: null },
          });
        }
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
  } catch (err) {
    console.error("Update contract error:", err);
    return NextResponse.json({ error: "Gagal memperbarui kontrak." }, { status: 500 });
  }
}
