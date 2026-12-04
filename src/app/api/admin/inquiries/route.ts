import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const inquiries = await prisma.inquiry.findMany({
    include: { room: { select: { roomNumber: true, type: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ inquiries });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const id = String(body.id || "");
  const status = String(body.status || "");
  if (!id || !["baru", "dihubungi", "selesai"].includes(status)) {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const updated = await prisma.inquiry.update({
    where: { id },
    data: { status },
  });
  return NextResponse.json({ ok: true, inquiry: updated });
}
