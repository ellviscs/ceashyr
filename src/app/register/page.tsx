"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CeashyrBrandMark,
  CheckIcon,
  InfoIcon,
} from "@/components/layout/SidebarIcons";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { dataProvider } from "@/services";

/**
 * Konten utama halaman Daftar Akun Pengelola & Informasi Pemulihan Akun (US-04).
 */
function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "forgot" ? "forgot" : "register";

  const [tab, setTab] = useState<"register" | "forgot">(initialTab);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");

  const switchTab = (next: "register" | "forgot") => {
    setTab(next);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!regEmail.trim() || !regEmail.includes("@")) {
      setErrorMsg("Masukkan alamat email yang valid.");
      return;
    }
    if (regPassword.trim().length < 8) {
      setErrorMsg("Kata sandi minimal 8 karakter.");
      return;
    }
    if (regPassword !== regConfirm) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await dataProvider.auth.registerAccount(
        regEmail,
        regPassword,
        "pengelola"
      );
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }

      setSuccessMsg(
        `Akun pengelola (${res.account.email}) berhasil didaftarkan. Mengalihkan ke halaman masuk...`
      );
      setTimeout(() => {
        router.push("/login");
      }, 900);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-ceashyr-mint relative overflow-x-hidden">
      <div className="w-full md:w-[49%] min-h-screen flex flex-col justify-center items-center px-4 sm:px-6 py-10 relative z-10">
        <div className="absolute top-4 right-4 z-20">
          <ThemeToggle variant="compact" />
        </div>

        <div className="w-full max-w-[420px] rounded-xl bg-ceashyr-cream shadow-ceashyr-float p-6 sm:p-8 border border-ceashyr-border space-y-5">
          <div className="flex items-center gap-2.5">
            <CeashyrBrandMark className="w-7 h-7 shrink-0" />
            <div>
              <p className="text-sm font-medium leading-none text-ceashyr-ink">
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

          {successMsg && (
            <div
              role="status"
              className="bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green text-xs font-medium rounded-lg px-3.5 py-2.5 flex items-center gap-2"
            >
              <CheckIcon className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {tab === "register" ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <h1 className="text-xl font-medium text-ceashyr-ink">
                  Buat akun pengelola
                </h1>
                <p className="text-xs text-ceashyr-muted mt-1">
                  Akun baru langsung tersimpan aman di database dengan seluruh
                  akses operasional kantin.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-ceashyr-ink mb-1.5">
                  Alamat email
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="nama@ceashyr.id"
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ceashyr-ink mb-1.5">
                  Kata sandi
                </label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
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
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60"
              >
                {isSubmitting ? "Mendaftarkan akun..." : "Daftar akun"}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <h1 className="text-xl font-medium text-ceashyr-ink">
                Pemulihan kata sandi
              </h1>
              <div className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-3.5 py-3 text-xs leading-relaxed flex items-start gap-2.5">
                <InfoIcon className="w-4 h-4 mt-0.5 shrink-0" />
                <span>
                  Kata sandi disimpan terenkripsi (<code className="font-mono">scrypt</code>)
                  di database server. Hubungi Admin Kantin KWU atau perbarui
                  variabel <code className="font-mono">SEED_*</code> untuk
                  menyetel ulang kredensial akun awal.
                </span>
              </div>
              <Link
                href="/login"
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium inline-flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Kembali ke halaman masuk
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
              Halaman utama
            </Link>
          </div>
        </div>
      </div>

      <div className="hidden md:block md:w-[51%] min-h-screen relative bg-ceashyr-mint overflow-hidden">
        <img
          src="/images/login-canteen-illustration.png"
          alt="Pengunjung menikmati makanan di meja kantin Ceashyr"
          className="w-full h-full object-cover object-right ceashyr-dark-media"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-ceashyr-mint to-transparent"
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
