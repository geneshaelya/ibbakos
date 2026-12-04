import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  verifyPassword,
  signSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { syncExpiredContracts } from "@/lib/contracts";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || "").trim();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Username/email dan password wajib diisi." },
        { status: 400 }
      );
    }

    // Ensure expired contracts are synced before login check
    await syncExpiredContracts();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: identifier }, { email: identifier }],
      },
      include: {
        tenant: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Username/email atau password salah." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Username/email atau password salah." },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        {
          error:
            "Masa sewa Anda telah berakhir atau akun dinonaktifkan. Hubungi pengelola untuk perpanjangan.",
        },
        { status: 403 }
      );
    }

    const token = await signSessionToken({
      userId: user.id,
      role: user.role === "admin" ? "admin" : "tenant",
      username: user.username,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.tenant?.fullName || "Admin Ibba Kos",
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat masuk. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
