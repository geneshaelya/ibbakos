import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getSiteSettings,
  SITE_SETTING_KEYS,
  type SiteSettingsData,
} from "@/lib/site-settings";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<SiteSettingsData>;

    await prisma.$transaction(
      SITE_SETTING_KEYS.map((key) => {
        const value = String(body[key] ?? "").trim();
        return prisma.siteSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        });
      })
    );

    const settings = await getSiteSettings();
    return NextResponse.json({ ok: true, settings });
  } catch (err) {
    console.error("Save site settings error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan web." },
      { status: 500 }
    );
  }
}
