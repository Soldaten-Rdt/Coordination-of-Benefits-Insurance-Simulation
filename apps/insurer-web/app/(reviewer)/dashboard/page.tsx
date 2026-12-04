"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  AtSign,
  BadgeCheck,
  Ban,
  Bed,
  BriefcaseMedical,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Download,
  FolderX,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { api } from "@/lib/api";
import { dateTime, rupiah } from "@/lib/format";
import { StatusBadge } from "@/components/ui";
import type {
  ActivityLog,
  ApiEnvelope,
  ClaimRow,
  DashboardSummary,
  PayerUser,
} from "@/types";

const FALLBACK_CLAIMS: ClaimRow[] = [
  {
    subclaim_code: "SUB-AST-002",
    case_number: "KAS-2026-001 (34 Th)",
    patient_name: "Aulia Ramadhani",
    plan_name: "GOLD-EXEC-889104 · Gold Exec Inpatient",
    hospital_name: "RS Jantung Nusantara",
    requested_amount: 72_500_000,
    status: "SUBMITTED",
  },
  {
    subclaim_code: "SUB-AST-015",
    case_number: "KAS-2026-004 (48 Th)",
    patient_name: "Ahmad Wijaya",
    plan_name: "SILV-44102-CORP · Silver Corporate Plus",
    hospital_name: "RS Siloam Kebon Jeruk",
    requested_amount: 42_000_000,
    status: "IN_REVIEW",
  },
  {
    subclaim_code: "SUB-AST-022",
    case_number: "KAS-2026-010 (52 Th)",
    patient_name: "Hendra Gunawan",
    plan_name: "PLAT-99201-IND · Platinum Individual Direct",
    hospital_name: "RS Mayapada Hospital",
    requested_amount: 88_500_000,
    status: "REVISION_REQUIRED",
  },
  {
    subclaim_code: "SUB-AST-009",
    case_number: "KAS-2025-099 (41 Th)",
    patient_name: "Budi Santoso",
    plan_name: "GOLD-EXEC-8812 · Gold Corporate VIP",
    hospital_name: "RS Sentra Medika",
    requested_amount: 18_200_000,
    status: "APPROVED",
  },
];

const FALLBACK_LOGS: ActivityLog[] = [
  {
    subclaim_code: "KAS-2026-001 (Aulia Ramadhani)",
    action: "Permintaan Audit Rincian Balon PTCA",
    notes:
      "dr. Triana meminta RS Jantung Nusantara mengunggah invoice pabrikan dan serial number catheter stent untuk adjudikasi ekses Rp 72.500.000.",
    created_at: "10:45 WIB",
  },
  {
    subclaim_code: "KAS-2025-099 (Budi Santoso)",
    action: "Klaim Disetujui Penuh CoB",
    notes:
      "Adjudikasi otomatis validasi BPJS Kelas 1 ke Eksekutif berhasil dieksekusi sejumlah Rp 18.200.000 via TPA Sentra Medika.",
    created_at: "09:12 WIB",
  },
  {
    action: "Pembaruan Batch Polis Korporat",
    notes:
      "Sinkronisasi 1.420 data member polis Telkomsel & Astra Group ke database verifikasi primer-sekunder.",
    created_at: "Kemarin",
  },
];

type QueueTab = "ALL" | "PRIORITY" | "AUDIT";

export default function DashboardPage() {
  const [summary, setSummary] = React.useState<DashboardSummary | null>(null);
  const [user, setUser] = React.useState<PayerUser | null>(null);
  const [isOffline, setIsOffline] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<QueueTab>("ALL");
  const [tableQuery, setTableQuery] = React.useState("");

  const load = React.useCallback(() => {
    Promise.all([
      api.get<ApiEnvelope<DashboardSummary>>("/api/dashboard/summary"),
      api.get<ApiEnvelope<PayerUser>>("/api/me"),
    ])
      .then(([dashboard, profile]) => {
        setSummary(dashboard.data);
        setUser(profile.data);
        setIsOffline(false);
      })
      .catch(() => {
        setIsOffline(true);
      });
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const kpi = summary?.kpi ?? {};
  const totalClaims = summary ? Number(kpi.total_claims ?? 0) : 84;
  const pendingReview = summary ? Number(kpi.pending_review ?? 0) : 12;
  const revisionRequired = summary ? Number(kpi.revision_required ?? 0) : 4;
  const approvedMonth = summary ? Number(kpi.approved_this_month ?? 0) : 65;
  const rejectedOrDed = summary
    ? Number(kpi.rejected_or_deductions ?? 0)
    : 3;

  const filteredClaims = React.useMemo(() => {
    const baseClaims = summary
      ? summary.recent_claims ?? []
      : FALLBACK_CLAIMS;
    const q = tableQuery.trim().toLowerCase();
    return baseClaims.filter((c) => {
      if (activeTab === "PRIORITY" && c.status !== "SUBMITTED") return false;
      if (
        activeTab === "AUDIT" &&
        c.status !== "REVISION_REQUIRED" &&
        c.status !== "IN_REVIEW"
      )
        return false;
      if (!q) return true;
      return (
        c.subclaim_code.toLowerCase().includes(q) ||
        c.patient_name.toLowerCase().includes(q) ||
        c.case_number.toLowerCase().includes(q) ||
        (c.plan_name || "").toLowerCase().includes(q) ||
        c.hospital_name.toLowerCase().includes(q)
      );
    });
  }, [activeTab, summary, tableQuery]);

  const logs =
    summary?.recent_activity && summary.recent_activity.length > 0
      ? summary.recent_activity
      : isOffline || !summary
        ? FALLBACK_LOGS
        : [];

  const entityName =
    user?.insurer_entity_name ||
    String(kpi.current_user_entity || "") ||
    "PT Asuransi Sehat Sentosa";

  function exportCsv() {
    const headers = [
      "ID Subklaim",
      "Kasus",
      "Pasien",
      "Polis / Plan",
      "Faskes",
      "Nominal Pengajuan",
      "Status",
    ];
    const rows = filteredClaims.map((c) => [
      c.subclaim_code,
      c.case_number,
      c.patient_name,
      c.plan_name || "Gold Executive Inpatient",
      c.hospital_name,
      String(c.requested_amount),
      c.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "rekap-klaim-sekunder-asuransi.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="w-full space-y-[16px]">
      {/* Breadcrumb & Hero Header */}
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-[6px] text-[11px] font-medium text-[#5B6B7B]"
          >
            <span>Payer Workspace</span>
            <span>&rsaquo;</span>
            <span className="font-semibold text-[#1F5F8B]">{entityName}</span>
            <span>&rsaquo;</span>
            <span className="font-bold text-[#0B3A5B]">
              Console Adjudikasi CoB
            </span>
          </nav>

          <h1 className="mt-[4px] text-[24px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[#0B3A5B]">
            Dashboard Review Klaim Asuransi
          </h1>

          <div className="mt-[6px]">
            <span className="inline-flex items-center gap-[5px] rounded-full bg-[#EAF0FB] px-[10px] py-[3.5px] text-[10.5px] font-bold text-[#0B3A5B]">
              <span className="h-[5px] w-[5px] rounded-full bg-[#D0214F]" />
              Penjamin Tambahan / Sekunder CoB
            </span>
          </div>

          <p className="mt-[6px] max-w-[620px] text-[12px] leading-[1.5] text-[#5B6B7B]">
            Kelola adjudikasi klaim koordinasi asuransi komersial (CoB),
            evaluasi batas limit polis, dan persetujuan selisih biaya rawat inap
            sesuai polis korporat &amp; individu aktif.
          </p>
        </div>

        {/* Kartu Profil Underwriter */}
        <div className="flex shrink-0 items-center gap-[12px] rounded-[12px] border border-[#E3EAF5] bg-white px-[16px] py-[13px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
          <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#0B3A5B] text-white">
            <ShieldCheck className="h-[20px] w-[20px]" strokeWidth={2} />
          </span>
          <div>
            <div className="text-[13px] font-extrabold leading-[1.25] text-[#0B3A5B]">
              {user?.full_name || "Bambang Sudarsono, S.E., AAK"}
            </div>
            <div className="mt-[2px] text-[10.5px] font-medium text-[#5B6B7B]">
              {user?.role_title || "Senior Claim Underwriter & Adjudicator"}
            </div>
            <div className="mt-[4px] flex flex-wrap items-center gap-[8px] text-[9.5px] font-bold uppercase tracking-[0.04em]">
              <span className="text-[#D0214F]">TPA INTEGRATED PORTAL</span>
              <span className="text-[#9AA7B5]">&bull;</span>
              <span className="text-[#A8510B]">PLATINUM / GOLD CORPORATE</span>
            </div>
          </div>
        </div>
      </header>

      {/* 5 Kartu KPI */}
      <section className="grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-5">
        <article className="rounded-[12px] border border-[#E3EAF5] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                KLAIM MASUK
              </div>
              <div className="mt-[8px] text-[28px] font-extrabold leading-none tabular-nums text-[#0B3A5B]">
                {totalClaims}
              </div>
            </div>
            <span className="flex h-[32px] w-[32px] items-center justify-center rounded-[8px] bg-[#EAF0FB] text-[#154B6B]">
              <ClipboardList className="h-[15px] w-[15px]" strokeWidth={2} />
            </span>
          </div>
          <p className="mt-[12px] flex items-center gap-1 text-[10.5px] font-semibold text-[#0B3A5B]">
            <TrendingUp className="h-[11.5px] w-[11.5px] text-[#154B6B]" />
            <span>+5 klaim hari ini (CoB RS)</span>
          </p>
        </article>

        <article className="rounded-[12px] border border-[#E3EAF5] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                MENUNGGU REVIEW
              </div>
              <div className="mt-[8px] text-[28px] font-extrabold leading-none tabular-nums text-[#0B3A5B]">
                {pendingReview}
              </div>
            </div>
            <span className="flex h-[32px] w-[32px] items-center justify-center rounded-[8px] bg-[#DCE8F9] text-[#154B6B]">
              <ClipboardCheck className="h-[15px] w-[15px]" strokeWidth={2} />
            </span>
          </div>
          <p className="mt-[12px] flex items-center gap-1 truncate text-[10.5px] font-medium text-[#5B6B7B]">
            <Clock3 className="h-[11.5px] w-[11.5px] shrink-0 text-[#D0214F]" />
            <span>Perhitungan limit manfaat</span>
          </p>
        </article>

        <article className="rounded-[12px] border border-[#F6D5DF] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase leading-[1.25] tracking-[0.04em] text-[#5B6B7B]">
                PERLU REVISI / AUDIT
              </div>
              <div className="mt-[6px] text-[28px] font-extrabold leading-none tabular-nums text-[#D0214F]">
                {revisionRequired}
              </div>
            </div>
            <span className="flex h-[32px] w-[32px] items-center justify-center rounded-[8px] bg-[#FCE4EA] text-[#D0214F]">
              <BriefcaseMedical className="h-[15px] w-[15px]" strokeWidth={2} />
            </span>
          </div>
          <p className="mt-[10px] truncate text-[10.5px] font-medium text-[#5B6B7B]">
            Rincian instrumen &amp; stent RS
          </p>
        </article>

        <article className="rounded-[12px] border border-[#E3EAF5] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                DISETUJUI BULAN INI
              </div>
              <div className="mt-[8px] text-[28px] font-extrabold leading-none tabular-nums text-[#0B3A5B]">
                {approvedMonth}
              </div>
            </div>
            <span className="flex h-[32px] w-[32px] items-center justify-center rounded-[8px] bg-[#EAF0FB] text-[#154B6B]">
              <BadgeCheck className="h-[15px] w-[15px]" strokeWidth={2} />
            </span>
          </div>
          <div className="mt-[12px] flex items-center justify-between text-[10.5px]">
            <span className="text-[#5B6B7B]">Total Disetujui</span>
            <strong className="font-extrabold text-[#0B3A5B]">
              {Number(kpi.total_approved_amount) > 0
                ? rupiah(kpi.total_approved_amount)
                : "Rp 2.85 M"}
            </strong>
          </div>
        </article>

        <article className="rounded-[12px] border border-[#E3EAF5] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                EKSES TERTOLAK
              </div>
              <div className="mt-[8px] text-[28px] font-extrabold leading-none tabular-nums text-[#0B3A5B]">
                {rejectedOrDed}
              </div>
            </div>
            <span className="flex h-[32px] w-[32px] items-center justify-center rounded-[8px] bg-[#EAF0FB] text-[#5B6B7B]">
              <FolderX className="h-[15px] w-[15px]" strokeWidth={2} />
            </span>
          </div>
          <p className="mt-[12px] truncate text-[10.5px] font-medium text-[#5B6B7B]">
            Melebihi plafon tahunan polis
          </p>
        </article>
      </section>

      {/* Grid Utama 2 Kolom */}
      <div className="grid grid-cols-1 items-start gap-[14px] lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
        {/* KOLOM KIRI: Tabel Pengajuan Klaim Sekunder */}
        <section className="overflow-hidden rounded-[12px] border border-[#E3EAF5] bg-white shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
          <header className="flex flex-wrap items-start justify-between gap-3 px-[18px] pb-[12px] pt-[16px]">
            <div>
              <h2 className="text-[16px] font-extrabold leading-[1.25] text-[#0B3A5B]">
                Pengajuan Klaim Sekunder (CoB) Terbaru
              </h2>
              <p className="mt-[3px] text-[11px] text-[#5B6B7B]">
                Daftar klaim gabungan BPJS Primer + {entityName}
              </p>
            </div>

            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-[6px] rounded-[8px] border border-[#DCE5F0] bg-white px-[11px] py-[6px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#F6F8FE] cursor-pointer"
              >
                <Download className="h-[12.5px] w-[12.5px]" />
                <span>Export Rekap</span>
              </button>
              <Link
                href="/claims"
                className="inline-flex items-center gap-[6px] rounded-[8px] border border-[#DCE5F0] bg-white px-[11px] py-[6px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#F6F8FE]"
              >
                <SlidersHorizontal className="h-[12.5px] w-[12.5px]" />
                <span>Filter Lanjutan</span>
              </Link>
            </div>
          </header>

          {/* Filter Pills + Search */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-[18px] pb-[12px]">
            <div className="flex flex-wrap items-center gap-[6px]">
              {(
                [
                  ["ALL", `Semua Pengajuan (${filteredClaims.length})`],
                  ["PRIORITY", `Prioritas Adjudikasi (${pendingReview})`],
                  ["AUDIT", "Ekses Kamar & Prosedur"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`rounded-full px-[12px] py-[5px] text-[10.5px] font-bold transition-colors cursor-pointer ${
                    activeTab === key
                      ? "bg-[#154B6B] text-white"
                      : "bg-[#EAF0FB] text-[#0B3A5B] hover:bg-[#DCE8F9]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[180px]">
              <Search className="pointer-events-none absolute left-[10px] top-1/2 h-[12.5px] w-[12.5px] -translate-y-1/2 text-[#5B6B7B]" />
              <input
                type="search"
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
                placeholder="Cari ID, Polis, Pasien..."
                className="h-[30px] w-full rounded-[7px] bg-[#F6F8FE] pl-[28px] pr-[10px] text-[11px] font-medium text-[#0B3A5B] placeholder:text-[#5B6B7B] outline-none focus:ring-1 focus:ring-[#154B6B]/30"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[690px] border-collapse text-left">
              <thead>
                <tr className="border-y border-[#E3EAF5] bg-[#F6F8FE] text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                  <th className="px-[16px] py-[10px]">ID SUBKLAIM</th>
                  <th className="px-[12px] py-[10px]">KASUS &amp; PASIEN</th>
                  <th className="px-[12px] py-[10px]">POLIS &amp; PLAN</th>
                  <th className="px-[12px] py-[10px]">FASKES / RS</th>
                  <th className="px-[12px] py-[10px] text-right">
                    PLAFON PENGAJUAN
                  </th>
                  <th className="px-[16px] py-[10px] text-center">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6]">
                {filteredClaims.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-[12px] text-[#5B6B7B]"
                    >
                      Belum ada klaim sekunder pada antrean ini.
                    </td>
                  </tr>
                ) : (
                  filteredClaims.slice(0, 6).map((claim) => {
                    const planParts = (
                      claim.plan_name || "GOLD-EXEC-889104 · Gold Exec Inpatient"
                    ).split("·");
                    return (
                      <tr
                        key={claim.subclaim_code}
                        className="transition-colors hover:bg-[#F8FAFE]"
                      >
                        <td className="whitespace-nowrap px-[16px] py-[14px]">
                          <Link
                            href={`/claims/${encodeURIComponent(claim.subclaim_code)}`}
                            className="inline-flex items-center gap-[6px] text-[12px] font-extrabold text-[#0B3A5B] hover:text-[#154B6B] hover:underline"
                          >
                            <span
                              className={`h-[6px] w-[6px] rounded-full ${
                                claim.status === "APPROVED"
                                  ? "bg-[#12805F]"
                                  : claim.status === "SUBMITTED"
                                    ? "bg-[#D0214F]"
                                    : "bg-[#D9730D]"
                              }`}
                            />
                            <span>{claim.subclaim_code}</span>
                          </Link>
                        </td>

                        <td className="px-[12px] py-[14px]">
                          <Link
                            href={`/claims/${encodeURIComponent(claim.subclaim_code)}`}
                            className="block text-[12px] font-bold text-[#0B3A5B] hover:text-[#154B6B]"
                          >
                            {claim.patient_name || "Pasien"}
                          </Link>
                          <span className="mt-[2px] block text-[10.5px] text-[#5B6B7B]">
                            {claim.case_number}
                          </span>
                        </td>

                        <td className="px-[12px] py-[14px]">
                          <span className="block text-[11.5px] font-bold text-[#154B6B]">
                            {planParts[0]?.trim()}
                          </span>
                          {planParts[1] && (
                            <span className="mt-[2px] block text-[10px] text-[#5B6B7B]">
                              {planParts[1].trim()}
                            </span>
                          )}
                        </td>

                        <td className="max-w-[160px] px-[12px] py-[14px]">
                          <span className="block truncate text-[11.5px] font-semibold text-[#0B3A5B]">
                            {claim.hospital_name}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-[12px] py-[14px] text-right">
                          <strong className="text-[12.5px] font-extrabold tabular-nums text-[#0B3A5B]">
                            {rupiah(claim.requested_amount)}
                          </strong>
                        </td>

                        <td className="whitespace-nowrap px-[16px] py-[14px] text-center">
                          <StatusBadge status={claim.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3EAF5] px-[18px] py-[12px] text-[11px] text-[#5B6B7B]">
            <span>
              Menampilkan{" "}
              <strong className="text-[#0B3A5B]">
                {Math.min(filteredClaims.length, 6)}
              </strong>{" "}
              dari{" "}
              <strong className="text-[#0B3A5B]">
                {filteredClaims.length}
              </strong>{" "}
              berkas aktif menunggu adjudikasi
            </span>

            <div className="flex items-center gap-[6px]">
              <span className="flex h-[28px] w-[28px] items-center justify-center rounded-[6px] border border-[#E3EAF5] text-[#9AA7B5]">
                <ChevronLeft className="h-3.5 w-3.5" />
              </span>
              <span className="px-2 text-[11px] font-bold text-[#0B3A5B]">
                1 / 1
              </span>
              <Link
                href="/claims"
                className="flex h-[28px] w-[28px] items-center justify-center rounded-[6px] border border-[#E3EAF5] text-[#0B3A5B] hover:bg-[#F6F8FE]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* KOLOM KANAN */}
        <aside className="min-w-0 space-y-[14px]">
          {/* Aturan Polis & Parameter CoB */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-[8px]">
                <AtSign
                  className="mt-[2px] h-[16px] w-[16px] shrink-0 text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <h2 className="text-[14.5px] font-bold leading-[1.25] text-[#0B3A5B]">
                  Aturan Polis &amp; Parameter CoB
                </h2>
              </div>

              <span className="rounded-[6px] bg-[#EAF0FB] px-[8px] py-[3px] text-[10px] font-bold text-[#154B6B]">
                v2026.1
              </span>
            </header>

            <p className="mt-[8px] text-[11px] leading-[1.45] text-[#5B6B7B]">
              Pedoman verifikasi selisih biaya penjaminan sekunder (Coordination
              of Benefits) untuk produk Platinum &amp; Gold Corporate.
            </p>

            <div className="mt-[12px] rounded-[10px] bg-[#EAF0FB]/80 p-[12px]">
              <div className="text-[11px] font-bold text-[#0B3A5B]">
                Formula Klaim Sekunder
              </div>
              <p className="mt-[4px] text-[10.5px] leading-[1.45] text-[#3E5366]">
                <strong className="text-[#0B3A5B]">Cover Sekunder</strong> =
                Biaya Nyata RS &ndash; Porsi Primer BPJS (INA-CBGs) hingga batas
                limit tahunan benefit rawat inap.
              </p>
            </div>

            <div className="mt-[12px]">
              <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                EXCLUSION &amp; OOP PARAMETER
              </div>

              <div className="mt-[8px] space-y-[8px]">
                <div className="rounded-[9px] bg-[#F4F7FD] p-[11px]">
                  <div className="flex items-center gap-[6px] text-[11px] font-bold text-[#0B3A5B]">
                    <Ban className="h-[13px] w-[13px] text-[#D0214F]" />
                    <span>Non-Medical &amp; Extras</span>
                  </div>
                  <p className="mt-[4px] text-[10.5px] leading-[1.4] text-[#5B6B7B]">
                    Suplemen herbal, termometer pribadi, administrasi non-medis
                    dibebankan ke pasien (OOP).
                  </p>
                </div>

                <div className="rounded-[9px] bg-[#F4F7FD] p-[11px]">
                  <div className="flex items-center gap-[6px] text-[11px] font-bold text-[#0B3A5B]">
                    <Bed className="h-[13px] w-[13px] text-[#D0214F]" />
                    <span>Batas Kamar (Room &amp; Board)</span>
                  </div>
                  <p className="mt-[4px] text-[10.5px] leading-[1.4] text-[#5B6B7B]">
                    Maksimal Rp 3.500.000/hari pada Plan Gold. Kelebihan
                    hari/upgrade di luar plafon menjadi porsi copay.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-[12px] rounded-[10px] bg-[#EAF0FB] p-[12px]">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#0B3A5B]">
                <span>Rasio Utilisasi Portofolio</span>
                <span>68.4%</span>
              </div>
              <div className="mt-[7px] h-[7px] w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-[#154B6B]"
                  style={{ width: "68.4%" }}
                />
              </div>
              <div className="mt-[6px] flex items-center justify-between text-[10px]">
                <span className="text-[#5B6B7B]">Target Aman: &le; 75%</span>
                <span className="font-bold text-[#D0214F]">
                  Status: Optimal
                </span>
              </div>
            </div>
          </section>

          {/* Linimasa Aktivitas Adjudikator */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-bold text-[#0B3A5B]">
                Linimasa Aktivitas Adjudikator
              </h2>
              <span className="h-[7px] w-[7px] rounded-full bg-[#D0214F]" />
            </header>

            <div className="mt-[14px] space-y-[13px]">
              {logs.length === 0 ? (
                <p className="py-3 text-[11.5px] text-[#5B6B7B]">
                  Belum ada aktivitas adjudikator.
                </p>
              ) : (
                logs.slice(0, 3).map((log, idx) => (
                  <div
                    key={`${log.subclaim_code ?? idx}-${idx}`}
                    className="relative border-l-2 border-[#E3EAF5] pl-[14px]"
                  >
                    <span
                      className={`absolute -left-[5px] top-[3px] h-[8px] w-[8px] rounded-full ${
                        idx === 0
                          ? "bg-[#D0214F]"
                          : idx === 1
                            ? "bg-[#0B3A5B]"
                            : "bg-[#9AA7B5]"
                      }`}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <strong className="text-[11.5px] font-bold leading-[1.3] text-[#0B3A5B]">
                        {(log.action || "Aktivitas Klaim").replaceAll("_", " ")}
                      </strong>
                      <span className="shrink-0 text-[10px] text-[#5B6B7B]">
                        {log.created_at?.includes("WIB") ||
                        log.created_at === "Kemarin"
                          ? log.created_at
                          : dateTime(log.created_at)}
                      </span>
                    </div>
                    {log.subclaim_code && (
                      <div className="mt-[2px] text-[10.5px] font-semibold text-[#154B6B]">
                        Klaim: {log.subclaim_code}
                      </div>
                    )}
                    <p
                      className={`mt-[5px] text-[10.5px] leading-[1.4] text-[#5B6B7B] ${
                        idx === 0
                          ? "rounded-[8px] bg-[#F4F7FD] p-[9px]"
                          : ""
                      }`}
                    >
                      {log.notes || "Keputusan adjudikasi tercatat."}
                    </p>
                  </div>
                ))
              )}
            </div>

            <Link
              href="/claims"
              className="mt-[14px] flex h-[34px] w-full items-center justify-center gap-[6px] rounded-[8px] bg-[#EAF0FB] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9]"
            >
              <span>Buka Log Lengkap Adjudikasi</span>
              <ArrowRight className="h-[13px] w-[13px]" />
            </Link>
          </section>
        </aside>
      </div>

      {/* Banner SOP Bawah */}
      <section className="flex flex-col justify-between gap-4 rounded-[12px] bg-[#0B3A5B] px-[20px] py-[16px] text-white sm:flex-row sm:items-center">
        <div className="flex items-start gap-[12px]">
          <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-white/10 text-white">
            <ShieldCheck className="h-[19px] w-[19px]" strokeWidth={2} />
          </span>
          <div>
            <h2 className="text-[13.5px] font-extrabold text-white">
              SOP Koordinasi Penjaminan (CoB Primer BPJS + {entityName})
            </h2>
            <p className="mt-[3px] max-w-[720px] text-[11px] leading-[1.45] text-[#B9D0EA]">
              Pastikan Lembar Verifikasi FPIC (Formulir Pengajuan Klaim CoB)
              telah dilegalisasi oleh PIC RS sebelum menerbitkan Surat Jaminan
              Lanjutan (SJL).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="shrink-0 rounded-[8px] bg-white px-[14px] py-[8px] text-[11px] font-extrabold text-[#0B3A5B] transition-colors hover:bg-[#EAF0FB] cursor-pointer"
        >
          Unduh Template Rekonsiliasi
        </button>
      </section>
    </div>
  );
}
