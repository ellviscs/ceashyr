"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CeashyrBrandMark,
  CheckIcon,
} from "@/components/layout/SidebarIcons";
import { dataProvider } from "@/services";
import type { UserRole } from "@/types";

type RegisterStep = "form" | "otp";
type ForgotStep = "email" | "otp" | "new_password" | "done";

/**
 * Konten utama halaman Daftar Akun & Pemulihan Kata Sandi (US-04).
 */
function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "forgot" ? "forgot" : "register";

  const [tab, setTab] = useState<"register" | "forgot">(initialTab);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [regStep, setRegStep] = useState<RegisterStep>("form");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regRole, setRegRole] = useState<UserRole>("pengelola");
  const [regOtp, setRegOtp] = useState("");

  const [forgotStep, setForgotStep] = useState<ForgotStep>("email");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const switchTab = (next: "register" | "forgot") => {
    setTab(next);
    setErrorMsg(null);
  };

  const handleRegisterFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!regEmail.trim() || !regEmail.includes("@")) {
      setErrorMsg("Masukkan alamat email yang valid.");
      return;
    }
    if (regPassword.trim().length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }
    if (regPassword !== regConfirm) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    setRegStep("otp");
  };

  const handleRegisterOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (regOtp.trim().length < 4) {
      setErrorMsg("Masukkan 4 digit kode konfirmasi (contoh: 1234).");
      return;
    }
    const res = await dataProvider.auth.registerAccount(
      regEmail,
      regPassword,
      regRole
    );
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    router.push("/login");
  };

  const handleForgotEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!forgotEmail.trim() || !forgotEmail.includes("@")) {
      setErrorMsg("Masukkan alamat email akun yang ingin dipulihkan.");
      return;
    }
    setForgotStep("otp");
  };

  const handleForgotOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (forgotOtp.trim().length < 4) {
      setErrorMsg("Masukkan 4 digit kode verifikasi (contoh: 1234).");
      return;
    }
    setForgotStep("new_password");
  };

  const handleNewPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPassword.trim().length < 6) {
      setErrorMsg("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    setForgotStep("done");
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-ceashyr-mint relative overflow-x-hidden">
      <div className="w-full md:w-[49%] min-h-screen flex flex-col justify-center items-center px-4 sm:px-6 py-10 relative z-10">
        <div className="w-full max-w-[420px] rounded-2xl bg-ceashyr-cream shadow-ceashyr-float p-6 sm:p-8 border border-ceashyr-border space-y-5">
          <div className="flex items-center gap-2.5">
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

          {/* Tab Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-ceashyr-field border border-ceashyr-border">
            <button
              type="button"
              onClick={() => switchTab("register")}
              className={`h-8 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
                tab === "register"
                  ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                  : "text-ceashyr-muted hover:text-ceashyr-ink"
              }`}
            >
              Daftar akun
            </button>
            <button
              type="button"
              onClick={() => switchTab("forgot")}
              className={`h-8 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
                tab === "forgot"
                  ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                  : "text-ceashyr-muted hover:text-ceashyr-ink"
              }`}
            >
              Lupa kata sandi
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="bg-ceashyr-red-soft border border-ceashyr-red/30 text-ceashyr-red text-xs font-medium rounded-lg px-3.5 py-2.5 flex items-center gap-2"
            >
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Alur Daftar Akun */}
          {tab === "register" && regStep === "form" && (
            <form onSubmit={handleRegisterFormSubmit} className="space-y-4">
              <h1 className="text-xl font-medium text-ceashyr-ink">
                Buat akun baru
              </h1>

              <div>
                <label className="block text-xs font-medium text-ceashyr-ink mb-1.5">
                  Alamat email
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ceashyr-ink mb-1.5">
                  Peran akun
                </label>
                <select
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value as UserRole)}
                  className="w-full h-10 px-3 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
                >
                  <option value="pengelola">Pengelola / Kasir</option>
                  <option value="ketua_kwu">Ketua KWU</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ceashyr-ink mb-1.5">
                  Kata sandi
                </label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ceashyr-ink mb-1.5">
                  Ulangi kata sandi
                </label>
                <input
                  type="password"
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
                />
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Lanjutkan verifikasi
              </button>
            </form>
          )}

          {tab === "register" && regStep === "otp" && (
            <form onSubmit={handleRegisterOtpSubmit} className="space-y-4">
              <div>
                <h1 className="text-xl font-medium text-ceashyr-ink">
                  Masukkan kode konfirmasi
                </h1>
                <p className="text-xs text-ceashyr-secondary mt-1">
                  Kode 4 digit dikirim ke{" "}
                  <span className="font-medium text-ceashyr-ink">
                    {regEmail}
                  </span>{" "}
                  (demo: 1234)
                </p>
              </div>

              <input
                type="text"
                maxLength={4}
                inputMode="numeric"
                value={regOtp}
                onChange={(e) => setRegOtp(e.target.value)}
                placeholder="1234"
                className="w-full h-12 text-center tracking-[0.5em] font-mono text-lg font-medium rounded-lg border border-ceashyr-border bg-ceashyr-field/70 focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange"
              />

              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Verifikasi dan daftar
              </button>
              <button
                type="button"
                onClick={() => setRegStep("form")}
                className="w-full text-xs text-ceashyr-muted hover:text-ceashyr-ink inline-flex items-center justify-center gap-1"
              >
                <ArrowLeftIcon className="w-3.5 h-3.5" />
                <span>Ubah data akun</span>
              </button>
            </form>
          )}

          {/* Alur Lupa Kata Sandi */}
          {tab === "forgot" && forgotStep === "email" && (
            <form onSubmit={handleForgotEmailSubmit} className="space-y-4">
              <h1 className="text-xl font-medium text-ceashyr-ink">
                Pulihkan akun
              </h1>
              <div>
                <label className="block text-xs font-medium text-ceashyr-ink mb-1.5">
                  Alamat email
                </label>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Kirim kode verifikasi
              </button>
            </form>
          )}

          {tab === "forgot" && forgotStep === "otp" && (
            <form onSubmit={handleForgotOtpSubmit} className="space-y-4">
              <div>
                <h1 className="text-xl font-medium text-ceashyr-ink">
                  Masukkan kode konfirmasi
                </h1>
                <p className="text-xs text-ceashyr-secondary mt-1">
                  Masukkan kode 4 digit untuk {forgotEmail} (demo: 1234)
                </p>
              </div>
              <input
                type="text"
                maxLength={4}
                inputMode="numeric"
                value={forgotOtp}
                onChange={(e) => setForgotOtp(e.target.value)}
                placeholder="1234"
                className="w-full h-12 text-center tracking-[0.5em] font-mono text-lg font-medium rounded-lg border border-ceashyr-border bg-ceashyr-field/70 focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Verifikasi kode
              </button>
            </form>
          )}

          {tab === "forgot" && forgotStep === "new_password" && (
            <form onSubmit={handleNewPasswordSubmit} className="space-y-4">
              <h1 className="text-xl font-medium text-ceashyr-ink">
                Buat kata sandi baru
              </h1>
              <div>
                <label className="block text-xs font-medium text-ceashyr-ink mb-1.5">
                  Kata sandi baru
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ceashyr-ink mb-1.5">
                  Konfirmasi kata sandi baru
                </label>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Simpan kata sandi baru
              </button>
            </form>
          )}

          {tab === "forgot" && forgotStep === "done" && (
            <div className="space-y-4">
              <div className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-4 py-3 text-xs font-medium flex items-center gap-2">
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>Kata sandi untuk {forgotEmail} telah diperbarui.</span>
              </div>
              <Link
                href="/login"
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                <span>Kembali ke halaman masuk</span>
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
            </div>
          )}

          <div className="pt-3 flex items-center justify-between text-xs border-t border-ceashyr-border">
            <Link
              href="/login"
              className="text-ceashyr-orange font-medium hover:underline underline-offset-4 inline-flex items-center gap-1"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              <span>Kembali ke halaman masuk</span>
            </Link>
            <Link
              href="/"
              className="text-ceashyr-muted hover:text-ceashyr-ink transition-colors duration-150 ease-ceashyr"
            >
              Beranda utama
            </Link>
          </div>
        </div>
      </div>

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

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ceashyr-mint flex items-center justify-center text-sm text-ceashyr-muted">
          Memuat halaman...
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
