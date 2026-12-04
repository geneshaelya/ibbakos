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
    const decision = String(body.decision || ""); // "sah" | "kurang" | "ditolak"
    const adminNote = body.adminNote ? String(body.adminNote).trim() : "";

    if (!["sah", "kurang", "ditolak"].includes(decision)) {
      return NextResponse.json({ error: "Keputusan tidak valid." }, { status: 400 });
    }

    if (decision === "ditolak" && !adminNote) {
      return NextResponse.json(
        { error: "Alasan penolakan wajib diisi saat menolak bukti transfer." },
        { status: 400 }
      );
    }

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { invoice: true },
    });

    if (!payment) {
      return NextResponse.json(
        { error: "Data pembayaran tidak ditemukan." },
        { status: 404 }
      );
    }

    if (payment.status !== "menunggu_verifikasi") {
      return NextResponse.json(
        { error: "Pembayaran ini sudah diverifikasi sebelumnya." },
        { status: 409 }
      );
    }

    const verifiedAmount =
      body.verifiedAmount !== undefined && Number(body.verifiedAmount) > 0
        ? Math.round(Number(body.verifiedAmount))
        : payment.amount;

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: decision,
          amount: decision === "kurang" ? verifiedAmount : payment.amount,
          adminNote: adminNote || null,
          verifiedAt: new Date(),
          verifiedById: admin.id,
        },
      });

      const inv = payment.invoice;
      if (decision === "sah") {
        await tx.invoice.update({
          where: { id: inv.id },
          data: {
            paidAmount: inv.amount,
            remainingAmount: 0,
            status: "lunas",
          },
        });
      } else if (decision === "kurang") {
        const newPaid = inv.paidAmount + verifiedAmount;
        const remaining = Math.max(0, inv.amount - newPaid);
        await tx.invoice.update({
          where: { id: inv.id },
          data: {
            paidAmount: newPaid,
            remainingAmount: remaining,
            status: remaining === 0 ? "lunas" : "menunggak",
          },
        });
      } else {
        // ditolak -> revert to belum_dibayar or menunggak if partial payment already existed
        await tx.invoice.update({
          where: { id: inv.id },
          data: {
            status: inv.paidAmount > 0 ? "menunggak" : "belum_dibayar",
          },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Verify payment error:", err);
    return NextResponse.json(
      { error: "Gagal memverifikasi pembayaran." },
      { status: 500 }
    );
  }
}
