import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const expenses = await prisma.expense.findMany({
    include: { recordedBy: { select: { username: true } } },
    orderBy: { date: "desc" },
  });

  return NextResponse.json({ expenses });
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const date = String(body.date || "");
    const category = String(body.category || "").trim();
    const description = String(body.description || "").trim();
    const amount = Number(body.amount);
    const receiptUrl = String(body.receiptUrl || "").trim();

    if (!date || !category || !description || !amount || amount <= 0 || !receiptUrl) {
      return NextResponse.json(
        { error: "Tanggal, kategori, deskripsi, nominal (> 0), dan foto nota wajib diisi." },
        { status: 400 }
      );
    }

    const expense = await prisma.expense.create({
      data: {
        date: new Date(date),
        category,
        description,
        amount: Math.round(amount),
        receiptUrl,
        recordedById: admin.id,
      },
    });

    return NextResponse.json({ ok: true, expense }, { status: 201 });
  } catch (err) {
    console.error("Create expense error:", err);
    return NextResponse.json(
      { error: "Gagal mencatat pengeluaran." },
      { status: 500 }
    );
  }
}
