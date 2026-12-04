"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BedDouble,
  Users,
  FileText,
  CreditCard,
  Wallet,
  Wrench,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";

interface BadgeCounts {
  pendingPaymentsCount?: number;
  pendingComplaintsCount?: number;
}

export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [badges, setBadges] = useState<BadgeCounts>({});

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d) {
          setBadges({
            pendingPaymentsCount: d.pendingPaymentsCount,
            pendingComplaintsCount: d.pendingComplaintsCount,
          });
        }
      })
      .catch(() => {});
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navItems = [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/kamar", label: "Kelola Kamar", icon: BedDouble },
    { href: "/admin/penghuni", label: "Penghuni & Akun", icon: Users },
    { href: "/admin/kontrak", label: "Kontrak & Tagihan", icon: FileText },
    {
      href: "/admin/pembayaran",
      label: "Verifikasi Bayar",
      icon: CreditCard,
      badge: badges.pendingPaymentsCount,
    },
    { href: "/admin/keuangan", label: "Keuangan & Nota", icon: Wallet },
    {
      href: "/admin/pengaduan",
      label: "Aduan & Saran",
      icon: Wrench,
      badge: badges.pendingComplaintsCount,
    },
    { href: "/admin/pengaturan", label: "Pengaturan Web", icon: Settings },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C85A32] text-sm font-extrabold text-white">
            IK
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-[#111315]">
              SIM Ibba Kos
            </p>
            <p className="truncate text-[11px] text-[#525866]">
              Sistem Informasi Manajemen
            </p>
          </div>
        </div>

        <nav className="mt-6 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`btn-tactile flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  active
                    ? "bg-[#111315] text-white"
                    : "text-[#525866] hover:bg-black/[0.04] hover:text-[#111315]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? "bg-[#C85A32] text-white"
                        : "bg-[#C85A32]/15 text-[#C85A32]"
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-black/[0.08] pt-4">
        <Link
          href="/"
          target="_blank"
          className="flex min-h-[40px] items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold text-[#525866] hover:bg-black/[0.04] hover:text-[#111315]"
        >
          Lihat Web Pengunjung
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="btn-tactile flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-black/[0.08] bg-white px-3.5 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" />
          Logout Admin
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAFAFA]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-black/[0.08] bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {SidebarContent}
        </div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-black/[0.08] bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C85A32] text-xs font-extrabold text-white">
              IK
            </div>
            <span className="text-sm font-extrabold text-[#111315]">
              SIM Ibba Kos
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.1]"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 w-72 bg-white">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-[#525866] hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
              {SidebarContent}
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
