import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateMissingInvoices, syncExpiredContracts } from "@/lib/contracts";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await syncExpiredContracts();
  await generateMissingInvoices();

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const [
    roomsKosong,
    roomsDihuni,
    activeContractsCount,
    unpaidInvoices,
    pendingPaymentsCount,
    pendingComplaints,
    monthPayments,
    monthExpenses,
    newInquiriesCount,
  ] = await Promise.all([
    prisma.room.count({ where: { status: "kosong" } }),
    prisma.room.count({ where: { status: "dihuni" } }),
    prisma.contract.count({ where: { status: "aktif" } }),
    prisma.invoice.findMany({
      where: { status: { in: ["belum_dibayar", "menunggak"] } },
      select: { remainingAmount: true },
    }),
    prisma.payment.count({ where: { status: "menunggu_verifikasi" } }),
    prisma.complaint.findMany({
      where: { status: "menunggu" },
      include: {
        room: { select: { roomNumber: true } },
        tenant: { select: { fullName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.payment.aggregate({
      where: {
        status: { in: ["sah", "kurang"] },
        verifiedAt: { gte: monthStart, lte: monthEnd },
      },
      _sum: { amount: true },
    }),
    prisma.expense.aggregate({
      where: { date: { gte: monthStart, lte: monthEnd } },
      _sum: { amount: true },
    }),
    prisma.inquiry.count({ where: { status: "baru" } }),
  ]);

  const totalUnpaidAmount = unpaidInvoices.reduce((sum, i) => sum + i.remainingAmount, 0);

  return NextResponse.json({
    roomsKosong,
    roomsDihuni,
    activeTenants: activeContractsCount,
    unpaidCount: unpaidInvoices.length,
    totalUnpaidAmount,
    pendingPaymentsCount,
    pendingComplaintsCount: pendingComplaints.length,
    pendingComplaints,
    monthIncome: monthPayments._sum.amount || 0,
    monthExpense: monthExpenses._sum.amount || 0,
    newInquiriesCount,
  });
}
