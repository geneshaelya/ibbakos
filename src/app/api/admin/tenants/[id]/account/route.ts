import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, hashPassword, generatePortalToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params; // tenantId
    const body = await req.json();

    const tenant = await prisma.tenant.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Penghuni tidak ditemukan." }, { status: 404 });
    }

    const username = body.username ? String(body.username).trim() : undefined;
    const newPassword = body.newPassword ? String(body.newPassword) : undefined;
    const isActive =
      typeof body.isActive === "boolean" ? body.isActive : undefined;
    const regenerateToken = Boolean(body.regenerateToken);

    if (!tenant.user) {
      return NextResponse.json(
        { error: "Penghuni belum memiliki akun login." },
        { status: 400 }
      );
    }

    if (username && username !== tenant.user.username) {
      if (username.length < 3) {
        return NextResponse.json(
          { error: "Username minimal 3 karakter." },
          { status: 400 }
        );
      }
      const dup = await prisma.user.findUnique({ where: { username } });
      if (dup) {
        return NextResponse.json(
          { error: `Username "${username}" sudah digunakan.` },
          { status: 409 }
        );
      }
    }

    if (newPassword && newPassword.length < 6) {
      return NextResponse.json(
        { error: "Password baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: tenant.user.id },
      data: {
        ...(username ? { username } : {}),
        ...(newPassword ? { passwordHash: await hashPassword(newPassword) } : {}),
        ...(typeof isActive === "boolean"
          ? {
              isActive,
              portalToken: isActive ? tenant.user.portalToken || generatePortalToken() : null,
            }
          : {}),
        ...(regenerateToken ? { portalToken: generatePortalToken() } : {}),
      },
      select: {
        id: true,
        username: true,
        isActive: true,
        portalToken: true,
      },
    });

    return NextResponse.json({ ok: true, account: updated });
  } catch (err) {
    console.error("Update tenant account error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui akun penghuni." },
      { status: 500 }
    );
  }
}
