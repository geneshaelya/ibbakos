import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import { put } from "@vercel/blob";
import { getSessionUser } from "@/lib/auth";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const ALLOWED_PROOF_MIMES: Record<string, string> = {
  ...ALLOWED_IMAGE_MIMES,
  "application/pdf": ".pdf",
};

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") || "image"); // "proof" | "image"

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "File tidak ditemukan." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Ukuran file melebihi batas maksimal 5 MB." },
        { status: 400 }
      );
    }

    const allowedMap = kind === "proof" ? ALLOWED_PROOF_MIMES : ALLOWED_IMAGE_MIMES;
    const ext = allowedMap[file.type];

    if (!ext) {
      return NextResponse.json(
        {
          error:
            kind === "proof"
              ? "Format file tidak didukung. Gunakan JPG, JPEG, PNG, WEBP, atau PDF."
              : "Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.",
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const filename = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;

    // Gunakan Vercel Blob di production jika BLOB_READ_WRITE_TOKEN tersedia
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`ibba-kos/${filename}`, buffer, {
        access: "public",
        contentType: file.type,
      });

      return NextResponse.json({
        url: blob.url,
        filename,
        size: file.size,
        mimeType: file.type,
      });
    }

    const uploadDir = path.join(process.cwd(), "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const filepath = path.join(uploadDir, filename);
    await fs.writeFile(filepath, buffer);

    return NextResponse.json({
      url: `/api/uploads/${filename}`,
      filename,
      size: file.size,
      mimeType: file.type,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Gagal mengunggah file. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
