"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangleIcon,
  CeashyrBrandMark,
  EyeIcon,
  EyeOffIcon,
} from "@/components/layout/SidebarIcons";
import { dataProvider } from "@/services";
import { SEED_ACCOUNTS } from "@/constants/seed-data";
import type { LoginValidationErrors } from "@/types";

/**
 * Halaman Masuk Multi-Peran (Ketua KWU & Pengelola/Kasir — US-04).
 */
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginValidationErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleEmailChange = (val: string) => {
    setEmail(val);
    if (fieldErrors.email || authError) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
      setAuthError(null);
    }
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (fieldErrors.password || authError) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
      setAuthError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const res = await dataProvider.auth.login(email, password);
    if (res.ok) {
      router.push(res.redirectPath);
      return;
    }

    if (res.fieldErrors) {
      setFieldErrors(res.fieldErrors);
      setAuthError(null);
    } else {
      setFieldErrors({});
      setAuthError(res.error);
    }
    setIsSubmitting(false);
  };

  const fillDemoAccount = (role: "ketua_kwu" | "pengelola") => {
    const acc = SEED_ACCOUNTS.find((a) => a.role === role);
    if (!acc) return;
    setEmail(acc.email);
    setPassword(acc.password);
    setFieldErrors({});
    setAuthError(null);
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-ceashyr-mint relative overflow-x-hidden">
      {/* Kolom Kiri: Form Masuk */}
      <div className="w-full md:w-[49%] min-h-screen flex flex-col justify-center items-center px-4 sm:px-6 py-10 relative z-10">
        <div className="w-full max-w-[420px] rounded-2xl bg-ceashyr-cream shadow-ceashyr-float p-6 sm:p-8 border border-ceashyr-border">
          <div className="flex items-center gap-2.5 mb-6">
            <CeashyrBrandMark className="w-7 h-7 shrink-0" />
            <div>
              <p className="text-sm font-semibold leading-none text-ceashyr-ink">
                Ceashyr
              </p>
              <p className="text-xs text-ceashyr-muted mt-1">
                Kantin KWU HIMATEKPAL ITS
              </p>
            </div>
          </div>

          <h1 className="text-2xl font-medium text-ceashyr-ink tracking-[-0.015em] mb-1">
            Masuk ke akun kantin
          </h1>
          <p className="text-xs text-ceashyr-secondary mb-5">
            Gunakan akun Ketua KWU atau Pengelola Kasir untuk melanjutkan
          </p>

          {authError && (
            <div
              role="alert"
              className="mb-4 bg-ceashyr-red-soft border border-ceashyr-red/30 text-ceashyr-red text-xs font-medium rounded-lg px-3.5 py-2.5 flex items-center gap-2"
            >
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-ceashyr-ink mb-1.5"
              >
                Alamat email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                placeholder="nama@gmail.com"
                className={`w-full h-10 px-3.5 rounded-lg border text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                  fieldErrors.email
                    ? "border-ceashyr-red bg-ceashyr-red-soft/50 focus:border-ceashyr-red"
                    : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                }`}
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs font-medium text-ceashyr-red flex items-center gap-1.5">
                  <AlertTriangleIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-ceashyr-ink mb-1.5"
              >
                Kata sandi
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  placeholder="Kata sandi"
                  className={`w-full h-10 pl-3.5 pr-10 rounded-lg border text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                    fieldErrors.password
                      ? "border-ceashyr-red bg-ceashyr-red-soft/50 focus:border-ceashyr-red"
                      : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ceashyr-muted hover:text-ceashyr-ink p-1 transition-colors duration-150 ease-ceashyr"
                >
                  {showPassword ? (
                    <EyeOffIcon className="w-4 h-4" />
                  ) : (
                    <EyeIcon className="w-4 h-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs font-medium text-ceashyr-red flex items-center gap-1.5">
                  <AlertTriangleIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{fieldErrors.password}</span>
                </p>
              )}
            </div>

            <div className="flex justify-start">
              <Link
                href="/register?tab=forgot"
                className="text-xs font-medium text-ceashyr-secondary hover:text-ceashyr-ink underline underline-offset-4 transition-colors duration-150 ease-ceashyr"
              >
                Lupa kata sandi
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover active:scale-[0.99] transition-[background-color,transform] duration-150 ease-ceashyr disabled:opacity-60"
            >
              {isSubmitting ? "Memproses" : "Masuk"}
            </button>
          </form>

          {/* Pintasan Akun Demo */}
          <div className="mt-6 pt-4 border-t border-ceashyr-border space-y-2">
            <p className="text-xs text-ceashyr-muted">Isi cepat akun demo</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount("ketua_kwu")}
                className="h-9 px-3 rounded-lg bg-ceashyr-peach border border-ceashyr-orange/25 text-ceashyr-peach-ink text-xs font-medium hover:bg-ceashyr-peach/80 transition-colors duration-150 ease-ceashyr"
              >
                Akun Ketua KWU
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount("pengelola")}
                className="h-9 px-3 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-border/40 transition-colors duration-150 ease-ceashyr"
              >
                Akun Pengelola
              </button>
            </div>
          </div>

          <p className="text-xs text-center text-ceashyr-muted mt-5">
            Belum terdaftar?{" "}
            <Link
              href="/register"
              className="text-ceashyr-orange font-medium hover:underline underline-offset-4"
            >
              Buat akun baru
            </Link>
          </p>
        </div>
      </div>

      {/* Kolom Kanan: Ilustrasi Kantin menyatu lembut ke latar kertas */}
      <div className="hidden md:block md:w-[51%] min-h-screen relative bg-ceashyr-mint overflow-hidden">
        <img
          src="/images/login-canteen-illustration.png"
          alt="Pengunjung menikmati makanan di meja kantin Ceashyr"
          className="w-full h-full object-cover object-right"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-[#F7F5F0] to-transparent"
        />
      </div>
    </div>
  );
}
