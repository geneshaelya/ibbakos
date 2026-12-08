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

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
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

    // Fallback to extension if mobile browser leaves file.type empty
    const rawExt = path.extname(file.name || "").toLowerCase();
    const resolvedMime = file.type || MIME_BY_EXT[rawExt] || "";

    const allowedMap = kind === "proof" ? ALLOWED_PROOF_MIMES : ALLOWED_IMAGE_MIMES;
    const ext = allowedMap[resolvedMime];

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

    // 1. Gunakan Vercel Blob jika BLOB_READ_WRITE_TOKEN tersedia
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`ibba-kos/${filename}`, buffer, {
        access: "public",
        contentType: resolvedMime,
      });

      return NextResponse.json({
        url: blob.url,
        filename,
        size: file.size,
        mimeType: resolvedMime,
      });
    }

    // 2. Di Vercel tanpa Blob token (filesystem read-only), kembalikan Data URL agar tersimpan langsung di DB
    if (process.env.VERCEL === "1") {
      const dataUrl = `data:${resolvedMime};base64,${buffer.toString("base64")}`;
      return NextResponse.json({
        url: dataUrl,
        filename,
        size: file.size,
        mimeType: resolvedMime,
      });
    }

    // 3. Lingkungan lokal / VPS: simpan ke folder uploads/ (fallback Data URL jika read-only)
    try {
      const uploadDir = path.join(process.cwd(), "uploads");
      await fs.mkdir(uploadDir, { recursive: true });
      const filepath = path.join(uploadDir, filename);
      await fs.writeFile(filepath, buffer);

      return NextResponse.json({
        url: `/api/uploads/${filename}`,
        filename,
        size: file.size,
        mimeType: resolvedMime,
      });
    } catch {
      const dataUrl = `data:${resolvedMime};base64,${buffer.toString("base64")}`;
      return NextResponse.json({
        url: dataUrl,
        filename,
        size: file.size,
        mimeType: resolvedMime,
      });
    }
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Gagal mengunggah file. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
