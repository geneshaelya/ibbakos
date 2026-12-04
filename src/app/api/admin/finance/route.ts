import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split("T")[0];
  const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toISOString()
    .split("T")[0];

  const startStr = req.nextUrl.searchParams.get("start") || defaultStart;
  const endStr = req.nextUrl.searchParams.get("end") || defaultEnd;

  const startDate = new Date(`${startStr}T00:00:00.000Z`);
  const endDate = new Date(`${endStr}T23:59:59.999Z`);

  if (endDate < startDate) {
    return NextResponse.json(
      { error: "Tanggal akhir harus lebih besar atau sama dengan tanggal awal." },
      { status: 400 }
    );
  }

  const [payments, expenses] = await Promise.all([
    prisma.payment.findMany({
      where: {
        status: { in: ["sah", "kurang"] },
        verifiedAt: { gte: startDate, lte: endDate },
      },
      include: {
        invoice: {
          include: {
            contract: {
              include: {
                room: { select: { roomNumber: true } },
                tenant: { select: { fullName: true } },
              },
            },
          },
        },
      },
      orderBy: { verifiedAt: "desc" },
    }),
    prisma.expense.findMany({
      where: {
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: "desc" },
    }),
  ]);

  const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netBalance = totalIncome - totalExpense;

  return NextResponse.json({
    start: startStr,
    end: endStr,
    totalIncome,
    totalExpense,
    netBalance,
    payments,
    expenses,
  });
}
