"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, LogIn, Smartphone } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [isStandalone, setIsStandalone] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua) && !standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  async function handleInstallApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!identifier.trim() || !password) {
      setError("Username/email dan password wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk. Periksa kembali akun Anda.");
        setLoading(false);
        return;
      }

      if (data.user.role === "admin") {
        router.push("/admin/dashboard");
      } else {
        router.push("/penghuni/dashboard");
      }
      router.refresh();
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F8F7F4] px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        {!isStandalone && (
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#5B6470] hover:text-[#14181C]"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda Ibba Kos
          </Link>
        )}
      </div>

      <div className="mx-auto my-8 w-full max-w-md rounded-3xl border border-black/[0.08] bg-white p-7 sm:p-9">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C85A32] text-sm font-extrabold text-white">
            IK
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#14181C]">
              Masuk ke Ibba Kos
            </h1>
            <p className="text-xs text-[#5B6470]">
              Portal Penghuni &amp; Pengelola
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="identifier"
              className="block text-xs font-semibold text-[#14181C]"
            >
              Username atau Email
            </label>
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Masukkan username atau email"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-black/[0.12] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#14181C] outline-none transition-colors focus:border-[#C85A32] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-[#14181C]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="min-h-[46px] w-full rounded-xl border border-black/[0.12] bg-[#F8F7F4] px-3.5 py-2.5 pr-11 text-sm text-[#14181C] outline-none transition-colors focus:border-[#C85A32] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Tampilkan password"
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#5B6470] hover:text-[#14181C]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-tactile flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B24B26] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {loading ? "Memverifikasi..." : "Masuk"}
          </button>
        </form>

        {installPrompt && !isStandalone && (
          <button
            type="button"
            onClick={handleInstallApp}
            className="btn-tactile mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#C85A32]/30 bg-[#C85A32]/10 px-4 py-2.5 text-sm font-semibold text-[#C85A32] hover:bg-[#C85A32]/15"
          >
            <Smartphone className="h-4 w-4" />
            Instal Aplikasi Ibba Kos di HP
          </button>
        )}

        {isIos && !isStandalone && (
          <div className="mt-4 rounded-xl border border-[#C85A32]/20 bg-[#C85A32]/5 p-3 text-xs text-[#14181C]">
            <span className="font-bold">Instal di iPhone:</span> Ketuk ikon{" "}
            <span className="font-semibold">Bagikan (Share)</span> di Safari lalu pilih{" "}
            <span className="font-semibold">Tambah ke Layar Utama</span>.
          </div>
        )}

        <div className="mt-6 rounded-xl border border-black/[0.06] bg-[#F8F7F4] p-3.5 text-xs text-[#5B6470]">
          <p className="font-semibold text-[#14181C]">Informasi Akun:</p>
          <p className="mt-1">
            Penghuni menerima username &amp; password awal dari pengelola saat mulai menyewa.
          </p>
        </div>
      </div>

      <p className="text-center text-xs text-[#5B6470]">
        &copy; {new Date().getFullYear()} Ibba Kos
      </p>
    </div>
  );
}
