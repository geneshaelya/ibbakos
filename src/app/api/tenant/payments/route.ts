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
    const invoiceId = String(body.invoiceId || "");
    const senderName = String(body.senderName || "").trim();
    const transferDate = String(body.transferDate || "");
    const amount = Number(body.amount);
    const proofUrl = String(body.proofUrl || "").trim();

    if (!invoiceId || !senderName || !transferDate || !amount || amount <= 0 || !proofUrl) {
      return NextResponse.json(
        { error: "Semua field dan bukti transfer wajib diisi dengan benar." },
        { status: 400 }
      );
    }

    const invoice = await prisma.invoice.findFirst({
      where: {
        id: invoiceId,
        contract: { tenantId: user.tenant.id },
      },
    });

    if (!invoice) {
      return NextResponse.json(
        { error: "Tagihan tidak ditemukan." },
        { status: 404 }
      );
    }

    // Edge Case 4: prevent duplicate submissions while waiting or already paid
    if (invoice.status === "menunggu_verifikasi" || invoice.status === "lunas") {
      return NextResponse.json(
        {
          error:
            invoice.status === "lunas"
              ? "Tagihan ini sudah lunas."
              : "Bukti transfer sedang menunggu verifikasi admin.",
        },
        { status: 409 }
      );
    }

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          invoiceId: invoice.id,
          senderName,
          transferDate: new Date(transferDate),
          amount: Math.round(amount),
          proofUrl,
          status: "menunggu_verifikasi",
        },
      });

      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: "menunggu_verifikasi" },
      });

      return created;
    });

    return NextResponse.json({ ok: true, payment }, { status: 201 });
  } catch (err) {
    console.error("Submit payment error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim bukti pembayaran." },
      { status: 500 }
    );
  }
}
