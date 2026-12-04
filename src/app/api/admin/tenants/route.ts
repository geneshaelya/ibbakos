import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, hashPassword, generatePortalToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateMissingInvoices } from "@/lib/contracts";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = String(req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

  const tenants = await prisma.tenant.findMany({
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          isActive: true,
          portalToken: true,
        },
      },
      contracts: {
        orderBy: { createdAt: "desc" },
        include: {
          room: { select: { id: true, roomNumber: true, type: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const filtered = q
    ? tenants.filter(
        (t) =>
          t.fullName.toLowerCase().includes(q) ||
          t.phone.toLowerCase().includes(q) ||
          t.contracts.some((c) => c.room.roomNumber.toLowerCase().includes(q))
      )
    : tenants;

  return NextResponse.json({ tenants: filtered });
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const phone = String(body.phone || "").trim();
    const nik = body.nik ? String(body.nik).trim() : null;
    const emergencyContact = body.emergencyContact
      ? String(body.emergencyContact).trim()
      : null;

    // Optional immediate room + contract + account creation
    const roomId = body.roomId ? String(body.roomId) : "";
    const username = String(body.username || "").trim();
    const email = body.email ? String(body.email).trim() : null;
    const password = String(body.password || "");
    const startDate = body.startDate ? String(body.startDate) : "";
    const endDate = body.endDate ? String(body.endDate) : "";
    const contractPrice = Number(body.contractPrice || 0);
    const billingPeriod = String(body.billingPeriod || "bulanan");

    if (!fullName || !phone) {
      return NextResponse.json(
        { error: "Nama lengkap dan nomor HP/WA penghuni wajib diisi." },
        { status: 400 }
      );
    }

    if (!username || username.length < 3 || !password || password.length < 6) {
      return NextResponse.json(
        { error: "Username (min 3 karakter) dan password awal (min 6 karakter) wajib diisi." },
        { status: 400 }
      );
    }

    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) {
      return NextResponse.json(
        { error: `Username "${username}" sudah digunakan.` },
        { status: 409 }
      );
    }

    if (email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } });
      if (existingEmail) {
        return NextResponse.json(
          { error: `Email "${email}" sudah digunakan.` },
          { status: 409 }
        );
      }
    }

    if (roomId) {
      const room = await prisma.room.findUnique({ where: { id: roomId } });
      if (!room || room.status !== "kosong") {
        return NextResponse.json(
          { error: "Kamar yang dipilih tidak tersedia (bukan berstatus kosong)." },
          { status: 400 }
        );
      }
      if (!startDate || !endDate || new Date(endDate) <= new Date(startDate)) {
        return NextResponse.json(
          { error: "Tanggal berakhir kontrak harus lebih besar dari tanggal mulai." },
          { status: 400 }
        );
      }
      if (!contractPrice || contractPrice <= 0) {
        return NextResponse.json(
          { error: "Harga kontrak harus lebih besar dari 0." },
          { status: 400 }
        );
      }
    }

    const passwordHash = await hashPassword(password);
    const portalToken = generatePortalToken();

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username,
          email,
          passwordHash,
          role: "tenant",
          isActive: true,
          portalToken,
        },
      });

      const tenant = await tx.tenant.create({
        data: {
          userId: user.id,
          fullName,
          phone,
          nik,
          emergencyContact,
        },
      });

      let contract = null;
      if (roomId) {
        contract = await tx.contract.create({
          data: {
            roomId,
            tenantId: tenant.id,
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
      }

      return { user, tenant, contract };
    });

    if (result.contract) {
      await generateMissingInvoices(result.contract.id);
    }

    return NextResponse.json({ ok: true, tenant: result.tenant }, { status: 201 });
  } catch (err) {
    console.error("Create tenant error:", err);
    return NextResponse.json(
      { error: "Gagal menambahkan data penghuni." },
      { status: 500 }
    );
  }
}
