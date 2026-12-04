"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldAlert, Loader2 } from "lucide-react";

export default function PortalTokenPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const res = await fetch("/api/auth/token-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: params.token }),
        });
        const data = await res.json();
        if (!active) return;

        if (!res.ok) {
          setError(data.error || "Akses Ditolak");
        } else {
          router.replace("/penghuni/dashboard");
        }
      } catch {
        if (active) setError("Akses Ditolak. Gagal memverifikasi tautan.");
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [params.token, router]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4">
        <div className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#111315]">
            Akses Ditolak
          </h1>
          <p className="mt-2 text-sm text-[#525866]">{error}</p>
          <Link
            href="/login"
            className="btn-tactile mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-[#111315] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Ke Halaman Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FAFAFA] px-4">
      <Loader2 className="h-7 w-7 animate-spin text-[#C85A32]" />
      <p className="text-sm font-medium text-[#525866]">
        Membuka portal kamar Anda...
      </p>
    </div>
  );
}
