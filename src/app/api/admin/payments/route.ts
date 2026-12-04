import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const payments = await prisma.payment.findMany({
    include: {
      invoice: {
        include: {
          contract: {
            include: {
              room: { select: { roomNumber: true, type: true } },
              tenant: { select: { fullName: true, phone: true } },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const unpaidInvoices = await prisma.invoice.findMany({
    where: { status: { in: ["belum_dibayar", "menunggak"] } },
    include: {
      contract: {
        include: {
          room: { select: { roomNumber: true } },
          tenant: { select: { fullName: true, phone: true } },
        },
      },
    },
    orderBy: { dueDate: "asc" },
  });

  return NextResponse.json({ payments, unpaidInvoices });
}
