"use client";

import React, { useId } from "react";

interface IconProps {
  active?: boolean;
  className?: string;
}

/**
 * Mark brand Ceashyr datar berbasis meja kasir & nota kantin.
 */
export function CeashyrBrandMark({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="28" height="28" rx="8" fill="rgb(var(--ceashyr-forest-rgb))" />
      <path
        d="M8.5 7.5H19.5V20.5L17 18.75L14 20.5L11 18.75L8.5 20.5V7.5Z"
        stroke="rgb(var(--ceashyr-forest-sub-rgb))"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 11.5H16.5M11.5 14.5H14.5"
        stroke="#FFFFFF"
        strokeOpacity="0.9"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Avatar kontak default lingkaran dengan siluet orang adaptif Light & Dark.
 * Memakai clipPath ID unik per instance agar tidak bentrok antara sidebar desktop dan header mobile.
 */
export function AvatarSilhouetteIcon({ className }: { className?: string }) {
  const clipId = useId();
  const svgClassName = ["rounded-full overflow-hidden", className]
    .filter(Boolean)
    .join(" ");

  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={svgClassName}
      aria-hidden="true"
    >
      <g clipPath={`url(#${clipId})`}>
        <rect width="44" height="44" rx="22" fill="rgb(var(--ceashyr-peach-rgb))" />
        <path
          d="M22 23C25.866 23 29 19.866 29 16C29 12.134 25.866 9 22 9C18.134 9 15 12.134 15 16C15 19.866 18.134 23 22 23Z"
          fill="rgb(var(--ceashyr-orange-rgb))"
        />
        <path
          d="M8.5 44V39.5C8.5 32.5 14.5 27.5 22 27.5C29.5 27.5 35.5 32.5 35.5 39.5V44H8.5Z"
          fill="rgb(var(--ceashyr-orange-rgb))"
        />
      </g>
      <rect
        x="0.75"
        y="0.75"
        width="42.5"
        height="42.5"
        rx="21.25"
        stroke="rgb(var(--ceashyr-orange-rgb))"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <defs>
        <clipPath id={clipId}>
          <rect width="44" height="44" rx="22" fill="white" />
        </clipPath>
      </defs>
    </svg>
  );
}

/**
 * Ikon Beranda / Dashboard (18px, stroke 1.5).
 */
export function DashboardGridIcon({
  active = false,
  className = "w-[18px] h-[18px]",
}: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${active ? "text-ceashyr-orange" : "text-current"} ${className}`.trim()}
      aria-hidden="true"
    >
      <path
        d="M7.083 2.5H3.75C3.06 2.5 2.5 3.06 2.5 3.75V7.083C2.5 7.774 3.06 8.333 3.75 8.333H7.083C7.774 8.333 8.333 7.774 8.333 7.083V3.75C8.333 3.06 7.774 2.5 7.083 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.25 2.5H12.917C12.227 2.5 11.667 3.06 11.667 3.75V7.083C11.667 7.774 12.227 8.333 12.917 8.333H16.25C16.941 8.333 17.5 7.774 17.5 7.083V3.75C17.5 3.06 16.941 2.5 16.25 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.083 11.667H3.75C3.06 11.667 2.5 12.226 2.5 12.917V16.25C2.5 16.94 3.06 17.5 3.75 17.5H7.083C7.774 17.5 8.333 16.94 8.333 16.25V12.917C8.333 12.226 7.774 11.667 7.083 11.667Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.25 11.667H12.917C12.227 11.667 11.667 12.226 11.667 12.917V16.25C11.667 16.94 12.227 17.5 12.917 17.5H16.25C16.941 17.5 17.5 16.94 17.5 16.25V12.917C17.5 12.226 16.941 11.667 16.25 11.667Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Ikon Katalog / Kelola Produk (kubus 3D, stroke 1.5).
 */
export function ProductCubeIcon({
  active = false,
  className = "w-[18px] h-[18px]",
}: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${active ? "text-ceashyr-orange" : "text-current"} ${className}`.trim()}
      aria-hidden="true"
    >
      <path
        d="M17.5 6.667C17.5 6.374 17.423 6.087 17.276 5.834C17.13 5.581 16.92 5.371 16.667 5.225L10.833 1.892C10.58 1.745 10.293 1.668 10 1.668C9.707 1.668 9.42 1.745 9.167 1.892L3.333 5.225C3.08 5.371 2.87 5.581 2.724 5.834C2.577 6.087 2.5 6.374 2.5 6.667V13.333C2.5 13.626 2.577 13.913 2.724 14.166C2.87 14.419 3.08 14.629 3.333 14.775L9.167 18.108C9.42 18.255 9.707 18.332 10 18.332C10.293 18.332 10.58 18.255 10.833 18.108L16.667 14.775C16.92 14.629 17.13 14.419 17.276 14.166C17.423 13.913 17.5 13.626 17.5 13.333V6.667Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.75 5.833L10 10M10 10L17.25 5.833M10 10V18.333"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Ikon Kasir / Pencatatan Penjualan (keranjang, stroke 1.5).
 */
export function CashierCartIcon({
  active = false,
  className = "w-[18px] h-[18px]",
}: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${active ? "text-ceashyr-orange" : "text-current"} ${className}`.trim()}
      aria-hidden="true"
    >
      <circle cx="6.667" cy="17.5" r="1.25" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="15.833" cy="17.5" r="1.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M1.708 1.708H3.375L5.591 12.058C5.673 12.437 5.884 12.776 6.188 13.017C6.492 13.257 6.87 13.384 7.258 13.375H15.408C15.787 13.374 16.155 13.244 16.45 13.007C16.746 12.769 16.952 12.437 17.033 12.067L18.408 5.875H4.266"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Ikon Rekap Kertas / OCR (kamera, stroke 1.5).
 */
export function PaperOcrCameraIcon({
  active = false,
  className = "w-[18px] h-[18px]",
}: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${active ? "text-ceashyr-orange" : "text-current"} ${className}`.trim()}
      aria-hidden="true"
    >
      <path
        d="M12.084 3.333H7.917L5.834 5.833H3.334C2.892 5.833 2.468 6.009 2.155 6.321C1.843 6.634 1.667 7.058 1.667 7.5V15C1.667 15.442 1.843 15.866 2.155 16.179C2.468 16.491 2.892 16.667 3.334 16.667H16.667C17.109 16.667 17.533 16.491 17.845 16.179C18.158 15.866 18.334 15.442 18.334 15V7.5C18.334 7.058 18.158 6.634 17.845 6.321C17.533 6.009 17.109 5.833 16.667 5.833H14.167L12.084 3.333Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10.833" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Ikon Laporan Penjualan (khusus Ketua KWU — US-15, stroke 1.5).
 */
export function SalesReportIcon({
  active = false,
  className = "w-[18px] h-[18px]",
}: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${active ? "text-ceashyr-orange" : "text-current"} ${className}`.trim()}
      aria-hidden="true"
    >
      <path
        d="M12.5 2.5H5C4.558 2.5 4.134 2.676 3.821 2.988C3.509 3.301 3.333 3.725 3.333 4.167V15.833C3.333 16.275 3.509 16.699 3.821 17.012C4.134 17.324 4.558 17.5 5 17.5H15C15.442 17.5 15.866 17.324 16.179 17.012C16.491 16.699 16.667 16.275 16.667 15.833V6.667L12.5 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 2.5V6.667H16.667"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.667 14.167V11.667M10 14.167V9.167M13.333 14.167V10.833"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Ikon Logout (stroke 1.5).
 */
export function LogoutDoorIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M7.5 17.5H4.167C3.725 17.5 3.301 17.324 2.988 17.012C2.676 16.699 2.5 16.275 2.5 15.833V4.167C2.5 3.725 2.676 3.301 2.988 2.988C3.301 2.676 3.725 2.5 4.167 2.5H7.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.333 14.167L17.5 10L13.333 5.833"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 10H7.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DownloadIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.333 13.333V15.833C3.333 16.293 3.706 16.667 4.167 16.667H15.833C16.293 16.667 16.667 16.293 16.667 15.833V13.333M10 3.333V12.5M10 12.5L6.667 9.167M10 12.5L13.333 9.167"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CalendarIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="14" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 8H17M7 2V5M13 2V5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function ChevronLeftIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronRightIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M7.5 15L12.5 10L7.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PlusIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M10 4.167V15.833M4.167 10H15.833" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MinusIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M4.167 10H15.833" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CheckIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M4.167 10.833L7.5 14.167L15.833 5.833" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CloseIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AlertTriangleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.575 3.217L1.517 15A1.667 1.667 0 0 0 2.942 17.5H17.058A1.667 1.667 0 0 0 18.483 15L11.425 3.217A1.667 1.667 0 0 0 8.575 3.217Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 7.5V10.833M10 14.167H10.008" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function InfoIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 9.167V13.333M10 6.667H10.008" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IncomingGoodsIcon({ className = "w-4 h-4", active = false }: { className?: string; active?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M3.333 5.833L10 2.5L16.667 5.833V14.167L10 17.5L3.333 14.167V5.833Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M3.333 5.833L10 9.167L16.667 5.833M10 9.167V17.5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      {active && <path d="M6.667 12.5L10 14.167L13.333 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  );
}

export function ArrowRightIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M4.167 10H15.833M10.833 5L15.833 10L10.833 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowLeftIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M15.833 10H4.167M9.167 5L4.167 10L9.167 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EyeIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EyeOffIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function ImageIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="3.333" width="15" height="13.333" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="7.083" cy="7.917" r="1.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M17.5 12.5L13.333 8.333L5.833 15.833" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FileTextIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M11.667 2.5H5C4.558 2.5 4.134 2.676 3.821 2.988C3.509 3.301 3.333 3.725 3.333 4.167V15.833C3.333 16.275 3.509 16.699 3.821 17.012C4.134 17.324 4.558 17.5 5 17.5H15C15.442 17.5 15.866 17.324 16.179 17.012C16.491 16.699 16.667 16.275 16.667 15.833V7.5L11.667 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M11.667 2.5V7.5H16.667M7.5 10.833H12.5M7.5 13.75H10.833" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function LockIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="3.333" y="9.167" width="13.333" height="8.333" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.667 9.167V5.833A3.333 3.333 0 0 1 13.333 5.833V9.167" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function PencilIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M14.167 2.5A2.357 2.357 0 0 1 17.5 5.833L6.25 17.083L2.083 17.917L2.917 13.75L14.167 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12.083 4.583L15.417 7.917" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function SearchIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="9.167" cy="9.167" r="5.833" stroke="currentColor" strokeWidth="1.5" />
      <path d="M16.667 16.667L13.333 13.333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function ListIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M4.167 5H15.833M4.167 10H15.833M4.167 15H15.833" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function GridIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="11" y="3" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="3" y="11" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="11" y="11" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function SunIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="3.333" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 2.5V4.167M10 15.833V17.5M4.697 4.697L5.875 5.875M14.125 14.125L15.303 15.303M2.5 10H4.167M15.833 10H17.5M4.697 15.303L5.875 14.125M14.125 5.875L15.303 4.697"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MoonIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M16.667 11.492A6.667 6.667 0 0 1 8.508 3.333a6.667 6.667 0 1 0 8.159 8.159Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MonitorIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="3.333" width="15" height="10" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.667 16.667H13.333M10 13.333V16.667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function TrashIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.75 5.5H16.25M7.5 5.5V3.75C7.5 3.34 7.84 3 8.25 3H11.75C12.16 3 12.5 3.34 12.5 3.75V5.5M5.5 5.5L6.2 15.6C6.24 16.39 6.9 17 7.69 17H12.31C13.1 17 13.76 16.39 13.8 15.6L14.5 5.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8.5 9V13.5M11.5 9V13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Ikon Utang Pelanggan (dompet/catatan tagihan, stroke 1.5).
 */
export function WalletIcon({
  active = false,
  className = "w-[18px] h-[18px]",
}: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${active ? "text-ceashyr-orange" : "text-current"} ${className}`.trim()}
      aria-hidden="true"
    >
      <path
        d="M15.833 5.833H4.167C3.246 5.833 2.5 6.58 2.5 7.5V15C2.5 15.92 3.246 16.667 4.167 16.667H15.833C16.754 16.667 17.5 15.92 17.5 15V7.5C17.5 6.58 16.754 5.833 15.833 5.833Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.167 5.833V4.167C14.167 3.725 13.991 3.301 13.679 2.988C13.366 2.676 12.942 2.5 12.5 2.5H5C4.558 2.5 4.134 2.676 3.821 2.988C3.509 3.301 3.333 3.725 3.333 4.167V6.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="14.167" cy="11.25" r="1" fill="currentColor" />
    </svg>
  );
}

/**
 * Ikon Pengaturan (roda gigi, stroke 1.5).
 */
export function SettingsGearIcon({
  active = false,
  className = "w-[18px] h-[18px]",
}: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${active ? "text-ceashyr-orange" : "text-current"} ${className}`.trim()}
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M16.167 12.5a1.375 1.375 0 0 0 .275 1.517l.05.05a1.667 1.667 0 1 1-2.359 2.358l-.05-.05a1.375 1.375 0 0 0-1.516-.275 1.375 1.375 0 0 0-.834 1.258v.142a1.667 1.667 0 0 1-3.333 0v-.075a1.375 1.375 0 0 0-.9-1.258 1.375 1.375 0 0 0-1.517.275l-.05.05a1.667 1.667 0 1 1-2.358-2.359l.05-.05a1.375 1.375 0 0 0 .275-1.516 1.375 1.375 0 0 0-1.258-.834H2.5a1.667 1.667 0 0 1 0-3.333h.075a1.375 1.375 0 0 0 1.258-.9 1.375 1.375 0 0 0-.275-1.517l-.05-.05A1.667 1.667 0 1 1 5.867 3.55l.05.05a1.375 1.375 0 0 0 1.516.275h.067a1.375 1.375 0 0 0 .833-1.258V2.5a1.667 1.667 0 0 1 3.334 0v.075a1.375 1.375 0 0 0 .833 1.258 1.375 1.375 0 0 0 1.517-.275l.05-.05a1.667 1.667 0 1 1 2.358 2.359l-.05.05a1.375 1.375 0 0 0-.275 1.516v.067a1.375 1.375 0 0 0 1.258.833h.142a1.667 1.667 0 0 1 0 3.334h-.075a1.375 1.375 0 0 0-1.258.833Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
