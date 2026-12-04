"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, Receipt, Wrench, UserCog, LogOut } from "lucide-react";

const NAV_ITEMS = [
  { href: "/penghuni/dashboard", label: "Kamar", icon: Home },
  { href: "/penghuni/pembayaran", label: "Tagihan", icon: Receipt },
  { href: "/penghuni/pengaduan", label: "Lapor", icon: Wrench },
  { href: "/penghuni/akun", label: "Akun", icon: UserCog },
];

export default function TenantShell({
  tenantName,
  children,
}: {
  tenantName?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24 md:pb-12">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-black/[0.08] bg-[#FAFAFA]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/penghuni/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C85A32] text-xs font-extrabold text-white">
              IK
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#111315]">Ibba Kos</p>
              <p className="text-[11px] text-[#525866]">
                {tenantName ? `Halo, ${tenantName}` : "Portal Penghuni"}
              </p>
            </div>
          </Link>

          {/* Desktop Tabs */}
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`btn-tactile inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold ${
                    active
                      ? "bg-[#111315] text-white"
                      : "text-[#525866] hover:bg-black/[0.04] hover:text-[#111315]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs font-semibold text-[#111315] hover:border-red-300 hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">{children}</main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.08] bg-white/95 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? "text-[#C85A32]" : "text-[#525866]"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
