"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { UserRole } from "@/types";
import { logout } from "@/lib/storage/repository";
import {
  ArrowRightIcon,
  AvatarSilhouetteIcon,
  CashierCartIcon,
  CeashyrBrandMark,
  DashboardGridIcon,
  LogoutDoorIcon,
  PaperOcrCameraIcon,
  ProductCubeIcon,
  SalesReportIcon,
} from "@/components/layout/SidebarIcons";

export type ActiveNavKey = "beranda" | "produk" | "kasir" | "rekap" | "laporan";

interface NavItemConfig {
  key: ActiveNavKey;
  label: string;
  mobileLabel: string;
  href: string;
  renderIcon: (active: boolean) => React.ReactNode;
}

interface AppShellProps {
  role: UserRole;
  activeNav: ActiveNavKey;
  title: string;
  subtitle?: string;
  email?: string;
  headerRightSlot?: React.ReactNode;
  onSwitchRole?: (nextRole: UserRole) => void;
  onLogout?: () => void;
  children: React.ReactNode;
}

function getNavItemsForRole(role: UserRole): NavItemConfig[] {
  if (role === "ketua_kwu") {
    return [
      {
        key: "beranda",
        label: "Beranda",
        mobileLabel: "Beranda",
        href: "/ketua",
        renderIcon: (active) => <DashboardGridIcon active={active} />,
      },
      {
        key: "produk",
        label: "Produk",
        mobileLabel: "Produk",
        href: "/produk",
        renderIcon: (active) => <ProductCubeIcon active={active} />,
      },
      {
        key: "kasir",
        label: "Kasir",
        mobileLabel: "Kasir",
        href: "/kasir",
        renderIcon: (active) => <CashierCartIcon active={active} />,
      },
      {
        key: "rekap",
        label: "Rekap kertas",
        mobileLabel: "Rekap",
        href: "/rekap-kertas",
        renderIcon: (active) => <PaperOcrCameraIcon active={active} />,
      },
      {
        key: "laporan",
        label: "Laporan penjualan",
        mobileLabel: "Laporan",
        href: "/laporan",
        renderIcon: (active) => <SalesReportIcon active={active} />,
      },
    ];
  }

  return [
    {
      key: "kasir",
      label: "Kasir",
      mobileLabel: "Kasir",
      href: "/kasir",
      renderIcon: (active) => <CashierCartIcon active={active} />,
    },
    {
      key: "rekap",
      label: "Rekap kertas",
      mobileLabel: "Rekap",
      href: "/rekap-kertas",
      renderIcon: (active) => <PaperOcrCameraIcon active={active} />,
    },
    {
      key: "produk",
      label: "Daftar produk",
      mobileLabel: "Produk",
      href: "/produk?mode=pengelola",
      renderIcon: (active) => <ProductCubeIcon active={active} />,
    },
  ];
}

/**
 * Shell layout terpadu dengan palet kertas hangat netral (#F7F5F0 / #FDFBF7):
 * - Tablet/Desktop (`>= 768px`): sidebar berlabel 240px (#F2EFE9) + area konten fluid max 1360px
 * - Mobile (`< 768px`): top compact bar + bottom navigation bar
 */
export function AppShell({
  role,
  activeNav,
  title,
  subtitle,
  email,
  headerRightSlot,
  onSwitchRole,
  onLogout,
  children,
}: AppShellProps) {
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const navItems = getNavItemsForRole(role);
  const resolvedEmail =
    email || (role === "ketua_kwu" ? "ketuakwu@gmail.com" : "kasir@gmail.com");
  const roleShortTitle = role === "ketua_kwu" ? "Ketua KWU" : "Pengelola / Kasir";

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
      return;
    }
    logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-ceashyr-mint text-ceashyr-ink flex flex-col md:flex-row overflow-x-hidden">
      {/* Sidebar Tablet / Desktop (240px) */}
      <aside className="hidden md:flex md:flex-col md:justify-between md:w-60 bg-ceashyr-sidebar border-r border-ceashyr-border p-4 shrink-0 sticky top-0 h-screen">
        <div>
          <Link
            href="/"
            className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-ceashyr-field/70 transition-colors duration-150 ease-ceashyr"
          >
            <CeashyrBrandMark className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <p className="text-base font-semibold leading-none text-ceashyr-ink">
                Ceashyr
              </p>
              <p className="text-xs text-ceashyr-muted mt-1 truncate">
                Kantin KWU HIMATEKPAL
              </p>
            </div>
          </Link>

          <div className="mt-6">
            <p className="text-xs text-ceashyr-muted px-3 mb-2">Menu</p>
            <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
              {navItems.map((item) => {
                const isActive = item.key === activeNav;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`h-9 px-3 rounded-lg flex items-center gap-2.5 text-sm font-medium border transition-[background-color,border-color,color] duration-150 ease-ceashyr ${
                      isActive
                        ? "bg-ceashyr-cream text-ceashyr-ink border-ceashyr-border shadow-ceashyr-card"
                        : "text-ceashyr-secondary border-transparent hover:bg-ceashyr-field/70 hover:text-ceashyr-ink"
                    }`}
                  >
                    <span
                      className={`w-[18px] h-[18px] flex items-center justify-center shrink-0 ${
                        isActive ? "text-ceashyr-orange" : "text-ceashyr-muted"
                      }`}
                    >
                      {item.renderIcon(isActive)}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="pt-4 border-t border-ceashyr-border space-y-3">
          <div className="px-2 flex items-center gap-2 text-xs text-ceashyr-muted">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isOnline ? "bg-ceashyr-green" : "bg-ceashyr-amber-ink"
              }`}
            />
            <span>{isOnline ? "PWA terhubung" : "Mode offline lokal"}</span>
          </div>

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <AvatarSilhouetteIcon className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-ceashyr-ink truncate">
                  {roleShortTitle}
                </p>
                <p className="text-xs text-ceashyr-muted truncate">
                  {resolvedEmail}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              aria-label="Keluar"
              className="w-8 h-8 rounded-lg text-ceashyr-muted hover:text-ceashyr-ink hover:bg-ceashyr-field flex items-center justify-center transition-colors duration-150 ease-ceashyr shrink-0"
            >
              <LogoutDoorIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header (< 768px) */}
      <header className="flex md:hidden items-center justify-between h-14 px-4 bg-ceashyr-sidebar border-b border-ceashyr-border sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <AvatarSilhouetteIcon className="w-8 h-8 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-ceashyr-ink truncate">
              {roleShortTitle}
            </p>
            <p className="text-[11px] text-ceashyr-muted truncate">
              {resolvedEmail}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-xs text-ceashyr-muted px-2 py-1">
            <span
              className={`w-2 h-2 rounded-full ${
                isOnline ? "bg-ceashyr-green" : "bg-ceashyr-amber-ink"
              }`}
            />
            {isOnline ? "Online" : "Offline"}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar"
            className="w-8 h-8 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center"
          >
            <LogoutDoorIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Konten Utama */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 md:pb-8">
        <div className="max-w-[1360px] w-full mx-auto px-4 md:px-8 pt-6 flex-1 flex flex-col">
          <header className="min-h-14 flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-ceashyr-border">
            <div className="min-w-0">
              <h1 className="text-2xl md:text-[28px] font-medium text-ceashyr-ink tracking-[-0.015em] leading-[1.15]">
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm text-ceashyr-secondary mt-1.5">
                  {subtitle}
                </p>
              )}
            </div>

            {(onSwitchRole || headerRightSlot) && (
              <div className="flex flex-wrap items-center gap-2">
                {onSwitchRole && (
                  <button
                    type="button"
                    onClick={() =>
                      onSwitchRole(role === "ketua_kwu" ? "pengelola" : "ketua_kwu")
                    }
                    className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-xs font-medium text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5"
                  >
                    <span>
                      {role === "ketua_kwu"
                        ? "Masuk sebagai Pengelola"
                        : "Masuk sebagai Ketua KWU"}
                    </span>
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </button>
                )}
                {headerRightSlot}
              </div>
            )}
          </header>

          <main className="pt-6 animate-ceashyr-enter flex-1">{children}</main>
        </div>
      </div>

      {/* Bottom Navigation Mobile (< 768px) */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-ceashyr-cream border-t border-ceashyr-border flex items-center justify-around py-2 px-2"
      >
        {navItems.map((item) => {
          const isActive = item.key === activeNav;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors duration-150 ease-ceashyr ${
                isActive
                  ? "bg-ceashyr-peach text-ceashyr-peach-ink"
                  : "text-ceashyr-secondary"
              }`}
            >
              {item.renderIcon(isActive)}
              <span>{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
