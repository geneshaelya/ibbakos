import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import crypto from "crypto";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "ibba_kos_session";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "ibba-kos-fallback-secret-key-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generatePortalToken(): string {
  return crypto.randomBytes(24).toString("hex"); // 48 chars cryptographically random
}

export interface SessionPayload {
  userId: string;
  role: "admin" | "tenant";
  username: string;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.userId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      role: payload.role === "admin" ? "admin" : "tenant",
      username: String(payload.username || ""),
    };
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      tenant: {
        include: {
          contracts: {
            orderBy: { createdAt: "desc" },
            include: { room: true },
          },
        },
      },
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return user;
}

export async function requireAdmin() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return null;
  }
  return user;
}

export async function requireTenant() {
  const user = await getSessionUser();
  if (!user || user.role !== "tenant" || !user.tenant) {
    return null;
  }
  return user;
}
