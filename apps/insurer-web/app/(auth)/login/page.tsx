"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  FileCheck2,
  Landmark,
  LockKeyhole,
  Shield,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { api, setToken } from "@/lib/api";
import type { ApiEnvelope, PayerUser } from "@/types";

const demoAccount = {
  email: "bambang.sudarsono@sehatsentosa.co.id",
  password: "SecurityToken@2025!",
};
interface LoginResult {
  access_token: string;
  user: PayerUser;
}

const features = [
  {
    icon: ShieldCheck,
    title: "Pemeriksaan Batas Manfaat Polis",
    body: "Evaluasi plafon tahunan, batas kamar harian, serta ketentuan polis korporat & individu.",
  },
  {
    icon: FileCheck2,
    title: "Adjudikasi Selisih Biaya (CoB)",
    body: "Simulasikan potongan item non-cover serta dampaknya pada ekses pasien secara akurat.",
  },
  {
    icon: Landmark,
    title: "Log Audit Multi-Tier",
    body: "Keputusan klaim sekunder tersinkronisasi otomatis ke Rumah Sakit dan terekam di jejak audit.",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState(demoAccount.email);
  const [password, setPassword] = React.useState(demoAccount.password);
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.login<ApiEnvelope<LoginResult>>({
        email: email.trim(),
        password,
      });
      if (!response.data.access_token) {
        throw new Error("Respons login tidak memuat access token.");
      }
      setToken(response.data.access_token);
      router.replace("/dashboard");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Login tidak berhasil. Silakan coba kembali."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-[#F6F8FE] text-[#0B3A5B]">
      <header className="flex h-[56px] items-center justify-between border-b border-[#E3EAF5] bg-white px-6">
        <div className="flex items-center gap-[10px]">
          <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#0B3A5B] text-white">
            <ShieldCheck className="h-[16px] w-[16px]" strokeWidth={2} />
          </span>
          <span className="text-[17px] font-extrabold tracking-[-0.01em] text-[#0B3A5B]">
            KAPJ Flow
          </span>
          <span className="hidden items-center gap-[6px] rounded-full bg-[#EAF0FB] px-[10px] py-[4px] text-[11px] font-semibold text-[#0B3A5B] sm:inline-flex">
            <span className="h-[5px] w-[5px] rounded-full bg-[#0B3A5B]" />
            Healthcare Settlement Infrastructure
          </span>
        </div>

        <div className="hidden items-center gap-6 text-[12px] font-semibold text-[#5B6B7B] md:flex">
          <span className="font-bold text-[#0B3A5B]">Sign In</span>
          <span>Institutional SSO</span>
          <span>Security Verification</span>
          <span>Audit Status</span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF0FB] px-3 py-1.5 text-[11px] font-bold text-[#154B6B]">
          <Shield className="h-3.5 w-3.5" /> TLS 1.3{" "}
          <span className="text-[#9AA7B5]">|</span> Insurer Node
        </span>
      </header>

      <div className="mx-auto w-full max-w-[1180px] px-6 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#DCE8F9] bg-[#EAF0FB] px-4 py-2.5 text-[11.5px] text-[#0B3A5B]">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#1E9E6A]" />
            <strong className="font-extrabold uppercase tracking-wider">
              Portal Penjamin Sekunder
            </strong>
            <span className="text-[#9AA7B5]">&bull;</span>
            <span className="text-[#5B6B7B]">
              PT Asuransi Sehat Sentosa / Adjudikasi CoB (:8083)
            </span>
          </span>
          <span className="hidden items-center gap-1.5 font-semibold text-[#154B6B] sm:flex">
            <ShieldCheck className="h-4 w-4" /> Otorisasi polis &amp; callback RS
          </span>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1180px] flex-1 items-center gap-10 px-6 py-8 lg:grid-cols-[1.2fr_0.9fr]">
        <section>
          <div className="mb-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#154B6B] px-3.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-white">
              Insurance Reviewer Console
            </span>
            <span className="rounded-full border border-[#DCE8F9] bg-white px-3.5 py-1 text-[10.5px] font-bold text-[#154B6B]">
              TPA &amp; Commercial CoB Gateway
            </span>
          </div>

          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#1F5F8B]">
            Portal Penjamin Sekunder / Supplementary Payer
          </p>
          <h1 className="max-w-xl text-[32px] font-extrabold leading-[1.18] tracking-[-0.02em] text-[#0B3A5B] md:text-[38px]">
            Masuk ke Portal Review Asuransi
          </h1>
          <p className="mt-3 max-w-xl text-[13.5px] leading-[1.6] text-[#5B6B7B]">
            Periksa pengajuan subklaim asuransi tambahan, verifikasi batas
            manfaat polis per kasus, dan kelola keputusan adjudikasi dalam skema
            koordinasi manfaat KAPJ.
          </p>

          <div className="mt-7 grid gap-3.5 sm:grid-cols-3">
            {features.map(({ icon: Icon, title, body }) => (
              <article
                key={title}
                className="rounded-[12px] border border-[#E3EAF5] bg-white p-4 shadow-[0_4px_18px_rgba(11,58,91,0.05)]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#EAF0FB] text-[#154B6B]">
                  <Icon className="h-[17px] w-[17px]" strokeWidth={2} />
                </span>
                <h2 className="mt-3 text-[13px] font-bold text-[#0B3A5B]">
                  {title}
                </h2>
                <p className="mt-1.5 text-[11px] leading-[1.45] text-[#5B6B7B]">
                  {body}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#DCE8F9] bg-[#EAF0FB] px-4 py-3">
            <div className="flex items-center gap-2.5 text-[12px] font-bold text-[#0B3A5B]">
              <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-white text-[#154B6B]">
                <BadgeCheck className="h-4 w-4" />
              </span>
              Kalkulator Ekses &amp; Potongan Non-Cover Aktif
            </div>
            <span className="text-[11px] font-semibold text-[#5B6B7B]">
              CoB Sekunder &middot; Preview API &middot; Callback RS
            </span>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[460px] rounded-[16px] border border-[#E3EAF5] bg-white p-6 shadow-[0_12px_36px_rgba(11,58,91,0.08)] sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF0FB] px-3 py-1 text-[10.5px] font-bold text-[#154B6B]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1E9E6A]" />
                Portal Adjudikator Terverifikasi
              </span>
              <h2 className="mt-3 text-[21px] font-extrabold tracking-[-0.01em] text-[#0B3A5B]">
                Masuk sebagai Underwriter
              </h2>
              <p className="mt-1 text-[12px] text-[#5B6B7B]">
                Gunakan akun korporasi yang terdaftar pada layanan penjamin.
              </p>
            </div>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#FFE4C4] px-2.5 py-1 text-[10px] font-bold text-[#A8510B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D9730D]" />
              Sandbox
            </span>
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-[10px] bg-[#EAF0FB] p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B3A5B] text-white">
              <UserRound className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-[12px] font-bold text-[#0B3A5B]">
                Bambang Sudarsono, S.E., AAK
              </strong>
              <span className="block text-[10.5px] text-[#5B6B7B]">
                Senior Claim Underwriter &amp; CoB Lead
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setEmail(demoAccount.email);
                setPassword(demoAccount.password);
                setError("");
              }}
              className="rounded-[6px] bg-white px-2.5 py-1.5 text-[10.5px] font-bold text-[#154B6B] shadow-xs hover:bg-[#F6F8FE] cursor-pointer"
            >
              Terapkan
            </button>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[11.5px] font-bold text-[#0B3A5B]">
                Email Korporasi Penjamin
              </span>
              <span className="relative block">
                <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B7B]" />
                <input
                  autoComplete="username"
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@perusahaan.co.id"
                  className="h-[42px] w-full rounded-[9px] border border-[#E3EAF5] bg-[#F6F8FE] pl-10 pr-3 text-[12.5px] font-medium text-[#0B3A5B] outline-none focus:border-[#154B6B] focus:bg-white"
                />
              </span>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[11.5px] font-bold text-[#0B3A5B]">
                Kata Sandi Akses Reviewer
              </span>
              <span className="relative block">
                <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B7B]" />
                <input
                  autoComplete="current-password"
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="h-[42px] w-full rounded-[9px] border border-[#E3EAF5] bg-[#F6F8FE] pl-10 pr-10 text-[12.5px] font-medium text-[#0B3A5B] outline-none focus:border-[#154B6B] focus:bg-white"
                />
                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#5B6B7B] hover:bg-[#EAF0FB] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </span>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-[9px] bg-[#FCE4EA] px-3.5 py-2.5 text-[11.5px] font-semibold text-[#D0214F]"
              >
                {error}
              </p>
            )}

            <button
              disabled={loading}
              className="flex h-[42px] w-full items-center justify-center gap-2 rounded-[9px] bg-[#154B6B] text-[12.5px] font-bold text-white transition-colors hover:bg-[#0B3A5B] disabled:cursor-wait disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {loading ? "Memverifikasi…" : "Masuk ke Reviewer Asuransi"}
              </span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-4 text-center text-[10.5px] text-[#5B6B7B]">
            KAPJ Flow — Insurance Reviewer Workspace &bull; Protected Healthcare
            Network
          </p>
        </section>
      </div>

      <footer className="flex flex-wrap justify-between gap-2 border-t border-[#E3EAF5] bg-white px-6 py-3.5 text-[11px] text-[#5B6B7B]">
        <span>&copy; 2026 KAPJ Flow Financial Adjudication Systems.</span>
        <span>
          Protected Healthcare Network &middot; Insurance Interoperable Node
        </span>
      </footer>
    </main>
  );
}
