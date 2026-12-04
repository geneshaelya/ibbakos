import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { syncExpiredContracts } from "@/lib/contracts";

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== "string" || token.length < 32) {
      return NextResponse.json({ error: "Akses Ditolak" }, { status: 403 });
    }

    await syncExpiredContracts();

    const user = await prisma.user.findUnique({
      where: { portalToken: token },
    });

    if (!user || !user.isActive || user.role !== "tenant") {
      return NextResponse.json(
        { error: "Akses Ditolak. Tautan tidak valid atau masa sewa berakhir." },
        { status: 403 }
      );
    }

    const jwt = await signSessionToken({
      userId: user.id,
      role: "tenant",
      username: user.username,
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE_NAME, jwt, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Akses Ditolak" }, { status: 403 });
  }
}
