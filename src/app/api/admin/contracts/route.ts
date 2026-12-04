import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateMissingInvoices, syncExpiredContracts } from "@/lib/contracts";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await syncExpiredContracts();
  await generateMissingInvoices();

  const contracts = await prisma.contract.findMany({
    include: {
      room: true,
      tenant: { include: { user: { select: { username: true, isActive: true } } } },
      invoices: { orderBy: { dueDate: "desc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ contracts });
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const roomId = String(body.roomId || "");
    const tenantId = String(body.tenantId || "");
    const startDate = String(body.startDate || "");
    const endDate = String(body.endDate || "");
    const contractPrice = Number(body.contractPrice);
    const billingPeriod = String(body.billingPeriod || "bulanan");

    if (!roomId || !tenantId || !startDate || !endDate || !contractPrice || contractPrice <= 0) {
      return NextResponse.json(
        { error: "Semua field kontrak wajib diisi dengan benar." },
        { status: 400 }
      );
    }

    if (new Date(endDate) <= new Date(startDate)) {
      return NextResponse.json(
        { error: "Tanggal berakhir harus lebih besar dari tanggal mulai." },
        { status: 400 }
      );
    }

    const room = await prisma.room.findUnique({ where: { id: roomId } });
    if (!room || room.status !== "kosong") {
      return NextResponse.json(
        { error: "Kamar tidak tersedia atau sedang dihuni." },
        { status: 400 }
      );
    }

    const contract = await prisma.$transaction(async (tx) => {
      const created = await tx.contract.create({
        data: {
          roomId,
          tenantId,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          contractPrice: Math.round(contractPrice),
          billingPeriod,
          status: "aktif",
        },
      });

      await tx.room.update({
        where: { id: roomId },
        data: { status: "dihuni" },
      });

      // Re-activate tenant's user account if it was deactivated
      const tenant = await tx.tenant.findUnique({ where: { id: tenantId } });
      if (tenant?.userId) {
        await tx.user.update({
          where: { id: tenant.userId },
          data: { isActive: true },
        });
      }

      return created;
    });

    await generateMissingInvoices(contract.id);

    return NextResponse.json({ ok: true, contract }, { status: 201 });
  } catch (err) {
    console.error("Create contract error:", err);
    return NextResponse.json({ error: "Gagal membuat kontrak." }, { status: 500 });
  }
}
