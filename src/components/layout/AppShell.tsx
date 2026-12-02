"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getNavRoutesForRole,
  type NavIconName,
  type NavKey,
} from "@/config/navigation";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { dataProvider } from "@/services";
import type { UserRole } from "@/types";
import {
  ArrowRightIcon,
  AvatarSilhouetteIcon,
  CashierCartIcon,
  CeashyrBrandMark,
  DashboardGridIcon,
  IncomingGoodsIcon,
  LogoutDoorIcon,
  PaperOcrCameraIcon,
  ProductCubeIcon,
  SalesReportIcon,
} from "@/components/layout/SidebarIcons";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export type ActiveNavKey = NavKey;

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

function renderNavIcon(icon: NavIconName, active: boolean): React.ReactNode {
  switch (icon) {
    case "dashboard":
      return <DashboardGridIcon active={active} />;
    case "product":
      return <ProductCubeIcon active={active} />;
    case "cashier":
      return <CashierCartIcon active={active} />;
    case "ocr":
      return <PaperOcrCameraIcon active={active} />;
    case "incoming":
      return <IncomingGoodsIcon active={active} />;
    case "report":
      return <SalesReportIcon active={active} />;
  }
}

/**
 * Shell layout terpadu adaptif Mode Terang (Warm Paper) & Mode Gelap (Warm Graphite):
 * - Tablet/Desktop (`>= 768px`): sidebar berlabel 256px + area konten fluid max 1440px
 * - Mobile (`< 768px`): header ringkas dengan toggle tema + bottom navigation bar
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
  const isOnline = useOnlineStatus();

  const navItems = getNavRoutesForRole(role);
  const resolvedEmail = email || "Memuat sesi...";
  const roleShortTitle = role === "ketua_kwu" ? "Admin" : "Pengelola";

  const handleLogout = async () => {
    if (onLogout) {
      onLogout();
      return;
    }
    await dataProvider.auth.logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-ceashyr-mint text-ceashyr-ink flex flex-col md:flex-row overflow-x-hidden">
      {/* Sidebar Tablet / Desktop (256px) */}
      <aside className="hidden md:flex md:flex-col md:justify-between md:w-64 bg-ceashyr-sidebar border-r border-ceashyr-border p-4 shrink-0 sticky top-0 h-screen">
        <div>
          <Link
            href="/"
            className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-ceashyr-field/70 transition-colors duration-150 ease-ceashyr"
          >
            <CeashyrBrandMark className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <p className="text-base font-medium leading-none text-ceashyr-ink">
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
                    className={`relative h-9 px-3 rounded-lg flex items-center gap-2.5 text-sm font-medium border transition-[background-color,border-color,color] duration-150 ease-ceashyr ${
                      isActive
                        ? "bg-ceashyr-cream text-ceashyr-ink border-ceashyr-border shadow-ceashyr-card before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-0.5 before:rounded-full before:bg-ceashyr-orange"
                        : "text-ceashyr-secondary border-transparent hover:bg-ceashyr-field/70 hover:text-ceashyr-ink"
                    }`}
                  >
                    <span
                      className={`w-[18px] h-[18px] flex items-center justify-center shrink-0 ${
                        isActive ? "text-ceashyr-orange" : "text-ceashyr-muted"
                      }`}
                    >
                      {renderNavIcon(item.icon, isActive)}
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
            <span>{isOnline ? "Database tersinkron" : "Mode offline lokal"}</span>
          </div>

          <ThemeToggle variant="segmented" />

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
            <p className="text-xs text-ceashyr-muted truncate">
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
          <ThemeToggle variant="compact" iconOnly />
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar"
            className="w-9 h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center"
          >
            <LogoutDoorIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Konten Utama */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 md:pb-8">
        <div className="max-w-[1440px] w-full mx-auto px-4 md:px-8 pt-6 flex-1 flex flex-col">
          <header className="min-h-14 flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-ceashyr-border">
            <div className="min-w-0">
              <h1 className="text-2xl md:text-[30px] font-medium text-ceashyr-ink tracking-[-0.02em] leading-[1.15]">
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
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-ceashyr-cream/95 backdrop-blur-sm border-t border-ceashyr-border flex items-center justify-around py-2 px-2"
      >
        {navItems.map((item) => {
          const isActive = item.key === activeNav;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ease-ceashyr ${
                isActive
                  ? "bg-ceashyr-peach text-ceashyr-peach-ink"
                  : "text-ceashyr-secondary"
              }`}
            >
              {renderNavIcon(item.icon, isActive)}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
