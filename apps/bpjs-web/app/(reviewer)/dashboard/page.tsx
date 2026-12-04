"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  Hourglass,
  MonitorCheck,
  Network,
  PlusSquare,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { api } from "@/lib/api";
import { dateTime, rupiah } from "@/lib/format";
import type {
  ActivityLog,
  ApiEnvelope,
  ClaimRow,
  DashboardSummary,
} from "@/types";

const FALLBACK_CLAIMS: ClaimRow[] = [
  {
    subclaim_code: "SUB-BPJS-001",
    case_number: "KAS-2026-001",
    patient_name: "Aulia Ramadhani",
    care_class: "34 Th • Rawat Inap Pav. Kartika",
    hospital_name: "RS Jantung Nusantara",
    diagnosis_icd10: "Plafon INA-CBG Kls 1",
    requested_amount: 37_500_000,
    status: "SUBMITTED",
    sla_remaining_hours: 4,
    created_at: "2026-10-14T09:15:00Z",
  },
  {
    subclaim_code: "SUB-BPJS-089",
    case_number: "KAS-2026-089",
    patient_name: "Hendra Kusuma",
    care_class: "52 Th • Bedah Orthopedi",
    hospital_name: "RS Siloam Kebon Jeruk",
    diagnosis_icd10: "INA-CBGs M-4-10-I",
    requested_amount: 22_000_000,
    status: "IN_REVIEW",
    created_at: "2026-10-14T08:40:00Z",
  },
  {
    subclaim_code: "SUB-BPJS-003",
    case_number: "KAS-2026-003",
    patient_name: "Siti Rahayu",
    care_class: "41 Th • Rawat Jalan Spesialis",
    hospital_name: "RS Cipto Mangunkusumo",
    diagnosis_icd10: "INA-CBGs Q-5-44-0",
    requested_amount: 1_850_000,
    status: "SUBMITTED",
    created_at: "2026-10-14T08:10:00Z",
  },
  {
    subclaim_code: "SUB-BPJS-042",
    case_number: "KAS-2026-042",
    patient_name: "Ahmad Wijaya",
    care_class: "58 Th • Kateterisasi Jantung",
    hospital_name: "RS Harapan Kita",
    diagnosis_icd10: "INA-CBGs I-4-12-II",
    requested_amount: 45_200_000,
    status: "REVISION_REQUIRED",
    created_at: "2026-10-13T16:30:00Z",
  },
];

const FALLBACK_FACILITIES = [
  { hospital_name: "RS Jantung Nusantara", total_claims: 34, approved_total: 640_000_000 },
  { hospital_name: "RS Harapan Kita", total_claims: 28, approved_total: 480_000_000 },
  { hospital_name: "RS Siloam Kebon Jeruk", total_claims: 19, approved_total: 308_500_000 },
];

const FALLBACK_ACTIVITIES: ActivityLog[] = [
  {
    subclaim_code: "SUB-BPJS-012",
    action: "CLAIM_APPROVED",
    notes: "Persetujuan klaim rawat inap berhasil · Disetujui Rp 18.500.000",
    actor_name: "RS Pertamina",
    created_at: "12m lalu",
  },
  {
    subclaim_code: "SUB-BPJS-007",
    action: "REVISION_REQUIRED",
    notes: "Dikembalikan ke faskes: revisi berkas SEP · Catatan: TTD DPJP buram",
    actor_name: "RS Medistra",
    created_at: "45m lalu",
  },
  {
    subclaim_code: "SUB-BPJS-004",
    action: "CLAIM_APPROVED",
    notes: "Persetujuan parsial subklaim BPJS · Disetujui Rp 6.420.000",
    actor_name: "RS Mayapada",
    created_at: "2j lalu",
  },
];

type QueueTab = "ALL" | "SLA_URGENT" | "EXECUTIVE" | "PROCEDURE";

export default function DashboardPage() {
  const [summary, setSummary] = React.useState<DashboardSummary | null>(null);
  const [isOffline, setIsOffline] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<QueueTab>("ALL");

  const load = React.useCallback(() => {
    setRefreshing(true);
    api
      .get<ApiEnvelope<DashboardSummary>>("/api/dashboard/summary")
      .then((response) => {
        setSummary(response.data);
        setIsOffline(false);
      })
      .catch(() => {
        setIsOffline(true);
      })
      .finally(() => setRefreshing(false));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const kpi = summary?.kpi ?? {};
  const totalClaims = summary ? Number(kpi.total_claims ?? 0) : 148;
  const pendingReview = summary ? Number(kpi.pending_review ?? 0) : 18;
  const inReview = summary ? Number(kpi.in_review ?? 0) : 9;
  const revisionRequired = summary ? Number(kpi.revision_required ?? 0) : 6;
  const approvedMonth = summary ? Number(kpi.approved_this_month ?? 0) : 115;

  const filteredClaims = React.useMemo(() => {
    const liveClaims = summary
      ? (summary.priority_claims?.length
          ? summary.priority_claims
          : summary.recent_claims) ?? []
      : FALLBACK_CLAIMS;

    return liveClaims.filter((c) => {
      if (activeTab === "SLA_URGENT") {
        return typeof c.sla_remaining_hours === "number"
          ? c.sla_remaining_hours <= 24
          : c.status === "SUBMITTED";
      }
      if (activeTab === "EXECUTIVE") {
        return (
          (c.care_class || "").toLowerCase().includes("eksekutif") ||
          (c.care_class || "").toLowerCase().includes("inap") ||
          (c.care_class || "").toLowerCase().includes("1")
        );
      }
      if (activeTab === "PROCEDURE") {
        return Boolean(c.procedure_icd9 || c.diagnosis_icd10);
      }
      return true;
    });
  }, [activeTab, summary]);

  const dist = summary?.decision_distribution ?? {
    APPROVED: 115,
    REVISION_REQUIRED: 24,
    REJECTED: 9,
  };
  const approvedCount = Number(dist.APPROVED ?? 0);
  const revCount = Number(dist.REVISION_REQUIRED ?? 0);
  const rejCount = Number(dist.REJECTED ?? 0);
  const distSum = approvedCount + revCount + rejCount;
  const approvedPct = distSum ? Math.round((approvedCount / distSum) * 100) : 78;
  const revPct = distSum ? Math.round((revCount / distSum) * 100) : 16;
  const rejPct = distSum ? Math.max(0, 100 - approvedPct - revPct) : 6;

  const facilities =
    summary?.faskes_mitra && summary.faskes_mitra.length > 0
      ? summary.faskes_mitra
      : isOffline || !summary
        ? FALLBACK_FACILITIES
        : [];

  const totalApprovedAmount = facilities.reduce(
    (sum, f) => sum + Number(f.approved_total || 0),
    0
  );

  const activities =
    summary?.recent_activity && summary.recent_activity.length > 0
      ? summary.recent_activity
      : isOffline || !summary
        ? FALLBACK_ACTIVITIES
        : [];

  function exportCsv() {
    const headers = [
      "ID Subklaim",
      "Kasus",
      "Pasien",
      "Faskes",
      "Nominal Pengajuan",
      "Status",
    ];
    const rows = filteredClaims.map((c) => [
      c.subclaim_code,
      c.case_number,
      c.patient_name,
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
    link.download = "rekap-verifikasi-bpjs.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="w-full space-y-[16px]">
      {/* Breadcrumb & Header */}
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-[6px] text-[11px] font-medium text-[#5B6B7B]"
          >
            <span>Payer Workspace</span>
            <span>&rsaquo;</span>
            <span className="font-semibold text-[#1F5F8B]">BPJS Kesehatan</span>
            <span>&rsaquo;</span>
            <span className="font-bold text-[#0B3A5B]">Dashboard</span>
          </nav>
          <h1 className="mt-[4px] text-[24px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[#0B3A5B]">
            Dashboard Review Klaim BPJS
          </h1>
          <p className="mt-[4px] max-w-[600px] text-[12px] leading-[1.5] text-[#5B6B7B]">
            Pantau antrean pengajuan subklaim JKN primer dari fasilitas kesehatan
            mitra dan eksekusi persetujuan klaim berjenjang.
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-[8px] sm:items-end">
          <Link
            href="/claims?filter=SLA_URGENT"
            className="inline-flex items-center gap-[6px] rounded-full bg-[#EAF0FB] px-[12px] py-[6px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9]"
          >
            <Clock3 className="h-[13px] w-[13px] text-[#D0214F]" strokeWidth={2} />
            <span>Filter Prioritas SLA</span>
            <span className="h-[6px] w-[6px] rounded-full bg-[#D0214F]" />
          </Link>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-[6px] rounded-full bg-[#154B6B] px-[14px] py-[7px] text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-[#0B3A5B] cursor-pointer"
          >
            <Download className="h-[13px] w-[13px]" strokeWidth={2} />
            <span>Ekspor Rekap Verifikasi (CSV)</span>
          </button>
        </div>
      </header>

      {/* 5 Kartu KPI */}
      <section className="grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-5">
        {/* KPI 1 */}
        <article className="relative overflow-hidden rounded-[12px] border border-[#E3EAF5] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <span className="pointer-events-none absolute -bottom-4 -right-4 h-16 w-16 rounded-full bg-[#EAF0FB]/70" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
              TOTAL KLAIM MASUK
            </span>
            <span className="flex h-[28px] w-[28px] items-center justify-center rounded-[8px] bg-[#EAF0FB] text-[#154B6B]">
              <ClipboardList className="h-[14px] w-[14px]" strokeWidth={2} />
            </span>
          </div>
          <div className="mt-[14px] flex items-baseline gap-1.5">
            <span className="text-[28px] font-extrabold leading-none tabular-nums text-[#0B3A5B]">
              {totalClaims}
            </span>
            <span className="text-[11px] font-semibold text-[#5B6B7B]">Klaim</span>
          </div>
          <p className="mt-[8px] text-[10.5px] font-semibold text-[#154B6B]">
            &uarr; +8 hari ini <span className="font-normal text-[#5B6B7B]">vs kemarin</span>
          </p>
        </article>

        {/* KPI 2 */}
        <article className="relative overflow-hidden rounded-[12px] border border-[#F6D5DF] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <span className="pointer-events-none absolute -bottom-4 -right-4 h-16 w-16 rounded-full bg-[#FCE4EA]/60" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
              MENUNGGU REVIEW
            </span>
            <span className="flex h-[28px] w-[28px] items-center justify-center rounded-[8px] bg-[#FCE4EA] text-[#D0214F]">
              <AlertTriangle className="h-[14px] w-[14px]" strokeWidth={2} />
            </span>
          </div>
          <div className="mt-[10px] flex items-baseline gap-1.5">
            <span className="text-[28px] font-extrabold leading-none tabular-nums text-[#D0214F]">
              {pendingReview}
            </span>
            <span className="text-[11px] font-semibold text-[#D0214F]">Klaim</span>
          </div>
          <div className="mt-[8px]">
            <span className="inline-flex items-center gap-[5px] rounded-[7px] bg-[#FCE4EA] px-[8px] py-[3px] text-[9.5px] font-bold leading-[1.2] text-[#D0214F]">
              <span className="h-[5px] w-[5px] shrink-0 rounded-full bg-[#D0214F]" />
              Tindakan Segera (&lt;24 Jam)
            </span>
          </div>
        </article>

        {/* KPI 3 */}
        <article className="relative overflow-hidden rounded-[12px] border border-[#E3EAF5] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <span className="pointer-events-none absolute -bottom-4 -right-4 h-16 w-16 rounded-full bg-[#EAF0FB]/70" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
              SEDANG DITINJAU
            </span>
            <span className="flex h-[28px] w-[28px] items-center justify-center rounded-[8px] bg-[#EAF0FB] text-[#154B6B]">
              <Hourglass className="h-[14px] w-[14px]" strokeWidth={2} />
            </span>
          </div>
          <div className="mt-[14px] flex items-baseline gap-1.5">
            <span className="text-[28px] font-extrabold leading-none tabular-nums text-[#0B3A5B]">
              {inReview}
            </span>
            <span className="text-[11px] font-semibold text-[#5B6B7B]">Klaim</span>
          </div>
          <p className="mt-[8px] flex items-center gap-1 text-[10.5px] font-semibold text-[#154B6B]">
            <FileText className="h-[11.5px] w-[11.5px]" />
            <span>Dalam analisis klinis</span>
          </p>
        </article>

        {/* KPI 4 */}
        <article className="relative overflow-hidden rounded-[12px] border border-[#E3EAF5] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <span className="pointer-events-none absolute -bottom-4 -right-4 h-16 w-16 rounded-full bg-[#FFE4C4]/50" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
              PERLU REVISI
            </span>
            <span className="flex h-[28px] w-[28px] items-center justify-center rounded-[8px] bg-[#FFE4C4] text-[#A8510B]">
              <FileUp className="h-[14px] w-[14px]" strokeWidth={2} />
            </span>
          </div>
          <div className="mt-[14px] flex items-baseline gap-1.5">
            <span className="text-[28px] font-extrabold leading-none tabular-nums text-[#6B4208]">
              {revisionRequired}
            </span>
            <span className="text-[11px] font-semibold text-[#5B6B7B]">Klaim</span>
          </div>
          <p className="mt-[8px] flex items-center gap-1 text-[10.5px] font-medium text-[#5B6B7B]">
            <Clock3 className="h-[11.5px] w-[11.5px]" />
            <span>Menunggu respons faskes</span>
          </p>
        </article>

        {/* KPI 5 */}
        <article className="relative overflow-hidden rounded-[12px] border border-[#E3EAF5] bg-white p-[15px] shadow-[0_4px_18px_rgba(11,58,91,0.05)]">
          <span className="pointer-events-none absolute -bottom-4 -right-4 h-16 w-16 rounded-full bg-[#EAF0FB]/70" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
              DISETUJUI BULAN INI
            </span>
            <span className="flex h-[28px] w-[28px] items-center justify-center rounded-[8px] bg-[#EAF0FB] text-[#154B6B]">
              <BadgeCheck className="h-[14px] w-[14px]" strokeWidth={2} />
            </span>
          </div>
          <div className="mt-[14px] flex items-baseline gap-1.5">
            <span className="text-[28px] font-extrabold leading-none tabular-nums text-[#0B3A5B]">
              {approvedMonth}
            </span>
            <span className="text-[11px] font-semibold text-[#5B6B7B]">Klaim</span>
          </div>
          <p className="mt-[8px] flex items-center gap-1 text-[10.5px] font-bold text-[#154B6B]">
            <Wallet className="h-[11.5px] w-[11.5px]" />
            <span>
              {totalApprovedAmount > 0 ? rupiah(totalApprovedAmount) : "Rp 1.42 Miliar"}
            </span>
          </p>
        </article>
      </section>

      {/* Banner VClaim */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#DCE8F9] bg-[#EAF0FB] px-[18px] py-[14px]">
        <div className="flex items-center gap-[12px]">
          <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-[#0B3A5B] text-white">
            <Network className="h-[19px] w-[19px]" strokeWidth={2} />
          </span>
          <div>
            <h2 className="text-[13.5px] font-extrabold text-[#0B3A5B]">
              Simulasi Adjudikasi Verifikasi VClaim v2.4 Aktif
            </h2>
            <p className="mt-[2px] text-[11.5px] text-[#5B6B7B]">
              Seluruh keputusan subklaim primer bersifat independen dan diproses
              sebelum koordinasi manfaat (CoB) asuransi swasta tambahan.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-[6px] rounded-[8px] bg-white px-[12px] py-[7px] text-[11px] font-bold text-[#0B3A5B] shadow-xs">
          <MonitorCheck className="h-[13px] w-[13px] text-[#154B6B]" strokeWidth={2} />
          Gateway Terhubung: KCU Jakarta Selatan
        </span>
      </section>

      {/* Grid Utama 2 Kolom */}
      <div className="grid grid-cols-1 items-start gap-[14px] lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
        {/* KOLOM KIRI */}
        <div className="min-w-0 space-y-[14px]">
          {/* Antrean Subklaim Prioritas */}
          <section className="overflow-hidden rounded-[12px] border border-[#E3EAF5] bg-white shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex flex-wrap items-center justify-between gap-2 px-[18px] pb-[10px] pt-[16px]">
              <div className="flex flex-wrap items-center gap-[8px]">
                <h2 className="text-[15px] font-bold text-[#0B3A5B]">
                  Antrean Subklaim Prioritas Verifikasi
                </h2>
                <span className="rounded-full bg-[#FCE4EA] px-[9px] py-[3px] text-[10px] font-bold text-[#D0214F]">
                  {pendingReview} Perlu Aksi
                </span>
              </div>

              <button
                type="button"
                onClick={load}
                className="inline-flex items-center gap-[5px] text-[10.5px] font-semibold text-[#5B6B7B] hover:text-[#0B3A5B] cursor-pointer"
              >
                <RefreshCw
                  className={`h-[12px] w-[12px] ${refreshing ? "animate-spin" : ""}`}
                />
                <span>Sinkron otomatis: 30 detik</span>
              </button>
            </header>

            {/* Filter Chips */}
            <div className="flex flex-wrap items-center gap-[6px] px-[18px] pb-[12px]">
              {(
                [
                  ["ALL", `Semua Prioritas (${filteredClaims.length})`],
                  ["SLA_URGENT", "Batas Waktu <24 Jam"],
                  ["EXECUTIVE", "Rawat Inap Eksekutif"],
                  ["PROCEDURE", "Tindakan Kateterisasi / Bedah"],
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

            {/* Tabel Antrean */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-[#E3EAF5] bg-[#F6F8FE] text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                    <th className="px-[16px] py-[10px]">ID SUBKLAIM</th>
                    <th className="px-[12px] py-[10px]">ID KASUS &amp; PASIEN</th>
                    <th className="px-[12px] py-[10px]">FASKES / RS</th>
                    <th className="px-[12px] py-[10px] text-right">TARIF INA-CBGS</th>
                    <th className="px-[12px] py-[10px] text-center">KELENGKAPAN</th>
                    <th className="px-[16px] py-[10px] text-right">TGL MASUK</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F6]">
                  {filteredClaims.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-12 text-center text-[12px] text-[#5B6B7B]"
                      >
                        Tidak ada klaim pada kategori antrean ini.
                      </td>
                    </tr>
                  ) : (
                    filteredClaims.slice(0, 6).map((claim) => {
                      const urgent =
                        typeof claim.sla_remaining_hours === "number" &&
                        claim.sla_remaining_hours <= 24;
                      const isRev = claim.status === "REVISION_REQUIRED";
                      return (
                        <tr
                          key={claim.subclaim_code}
                          className="transition-colors hover:bg-[#F8FAFE]"
                        >
                          <td className="whitespace-nowrap px-[16px] py-[14px]">
                            <Link
                              href={`/claims/${encodeURIComponent(claim.subclaim_code)}`}
                              className="inline-flex items-center gap-[5px] text-[12px] font-extrabold text-[#154B6B] hover:text-[#0B3A5B] hover:underline"
                            >
                              <span>{claim.subclaim_code}</span>
                              <ExternalLink className="h-[11px] w-[11px] text-[#5B6B7B]" />
                            </Link>
                            {urgent && (
                              <div className="mt-[3px] flex items-center gap-[4px] text-[10px] font-bold text-[#D0214F]">
                                <Clock3 className="h-[10.5px] w-[10.5px]" />
                                <span>SLA: {claim.sla_remaining_hours} jam lagi</span>
                              </div>
                            )}
                          </td>

                          <td className="px-[12px] py-[14px]">
                            <Link
                              href={`/claims/${encodeURIComponent(claim.subclaim_code)}`}
                              className="block text-[12px] font-bold text-[#0B3A5B] hover:text-[#154B6B]"
                            >
                              {claim.patient_name || "Pasien"}
                            </Link>
                            {claim.care_class && (
                              <span className="mt-[2px] block text-[10.5px] leading-[1.3] text-[#5B6B7B]">
                                {claim.care_class}
                              </span>
                            )}
                            <span className="mt-[2px] block text-[10px] font-medium text-[#9AA7B5]">
                              {claim.case_number}
                            </span>
                          </td>

                          <td className="max-w-[160px] px-[12px] py-[14px]">
                            <span className="block text-[11.5px] font-semibold leading-[1.3] text-[#0B3A5B]">
                              {claim.hospital_name}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-[12px] py-[14px] text-right">
                            <div className="text-[12.5px] font-extrabold tabular-nums text-[#0B3A5B]">
                              {rupiah(claim.requested_amount)}
                            </div>
                            <div className="mt-[2px] text-[10px] text-[#5B6B7B]">
                              {claim.diagnosis_icd10 || "Plafon INA-CBG"}
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-[12px] py-[14px] text-center">
                            <span
                              className={`inline-flex items-center gap-[4px] rounded-full px-[9px] py-[3.5px] text-[10px] font-bold ${
                                isRev
                                  ? "bg-[#FFE4C4] text-[#A8510B]"
                                  : "bg-[#EAF0FB] text-[#154B6B]"
                              }`}
                            >
                              <CheckCircle2 className="h-[11px] w-[11px]" />
                              <span>{isRev ? "Perlu Revisi" : "4/4 Berkas"}</span>
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-[16px] py-[14px] text-right text-[10.5px] text-[#5B6B7B]">
                            {dateTime(claim.created_at ?? claim.sla_deadline)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3EAF5] px-[18px] py-[12px] text-[11px] text-[#5B6B7B]">
              <span>
                Menampilkan {Math.min(filteredClaims.length, 6)} dari{" "}
                {filteredClaims.length} klaim prioritas antrean verifikasi
              </span>
              <div className="flex items-center gap-[5px]">
                <span className="flex h-[28px] w-[28px] items-center justify-center rounded-[6px] border border-[#E3EAF5] text-[#9AA7B5]">
                  <ChevronLeft className="h-3.5 w-3.5" />
                </span>
                <span className="flex h-[28px] w-[28px] items-center justify-center rounded-[6px] bg-[#154B6B] text-[11px] font-bold text-white">
                  1
                </span>
                <Link
                  href="/claims"
                  className="flex h-[28px] items-center gap-1 rounded-[6px] border border-[#E3EAF5] px-2.5 text-[11px] font-bold text-[#0B3A5B] hover:bg-[#F6F8FE]"
                >
                  Semua <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </section>

          {/* Pedoman Ringkas Verifikasi INA-CBG Payer */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-center gap-[8px]">
              <ClipboardCheck
                className="h-[16px] w-[16px] text-[#0B3A5B]"
                strokeWidth={2}
              />
              <h2 className="text-[14.5px] font-bold text-[#0B3A5B]">
                Pedoman Ringkas Verifikasi INA-CBG Payer
              </h2>
            </header>

            <div className="mt-[12px] grid grid-cols-1 gap-[12px] sm:grid-cols-3">
              {[
                [
                  "1. Validasi SEP & Identitas",
                  "Pastikan nomor kepesertaan aktif dan eligibilitas rujukan sesuai ketentuan berjenjang faskes rujukan.",
                ],
                [
                  "2. Kesesuaian Koding ICD",
                  "Diagnosis primer ICD-10 dan prosedur tindakan ICD-9-CM wajib sinkron dengan resume medis otentik DPJP.",
                ],
                [
                  "3. Verifikasi Subklaim CoB",
                  "Nilai subklaim BPJS harus sesuai plafon paket INA-CBGs sebelum sisa biaya diteruskan ke asuransi mitra.",
                ],
              ].map(([title, desc]) => (
                <div
                  key={title}
                  className="rounded-[10px] bg-[#EAF0FB]/80 p-[12px]"
                >
                  <div className="flex items-center gap-[6px] text-[11.5px] font-bold text-[#154B6B]">
                    <ShieldCheck className="h-[13px] w-[13px] shrink-0" />
                    <span>{title}</span>
                  </div>
                  <p className="mt-[6px] text-[11px] leading-[1.45] text-[#5B6B7B]">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* KOLOM KANAN */}
        <aside className="min-w-0 space-y-[14px]">
          {/* Distribusi Keputusan BPJS */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-bold text-[#0B3A5B]">
                Distribusi Keputusan BPJS
              </h2>
              <span className="text-[10.5px] font-medium text-[#5B6B7B]">
                Bulan Berjalan
              </span>
            </header>

            <div className="mt-[12px] flex h-[10px] w-full overflow-hidden rounded-full bg-[#EAF0FB]">
              <div
                className="h-full bg-[#0B3A5B]"
                style={{ width: `${approvedPct}%` }}
              />
              <div
                className="h-full bg-[#E8B96A]"
                style={{ width: `${revPct}%` }}
              />
              <div
                className="h-full bg-[#D0214F]"
                style={{ width: `${rejPct}%` }}
              />
            </div>

            <div className="mt-[14px] grid grid-cols-3 gap-2">
              <div>
                <div className="flex items-center gap-[5px] text-[10.5px] font-semibold text-[#0B3A5B]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#0B3A5B]" />
                  Disetujui
                </div>
                <div className="mt-[3px] text-[17px] font-extrabold text-[#0B3A5B]">
                  {approvedPct}%
                </div>
                <div className="text-[10px] text-[#5B6B7B]">
                  {approvedCount} Klaim
                </div>
              </div>

              <div>
                <div className="flex items-center gap-[5px] text-[10.5px] font-semibold text-[#6B4208]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#E8B96A]" />
                  Revisi
                </div>
                <div className="mt-[3px] text-[17px] font-extrabold text-[#6B4208]">
                  {revPct}%
                </div>
                <div className="text-[10px] text-[#5B6B7B]">{revCount} Klaim</div>
              </div>

              <div>
                <div className="flex items-center gap-[5px] text-[10.5px] font-semibold text-[#D0214F]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#D0214F]" />
                  Ditolak
                </div>
                <div className="mt-[3px] text-[17px] font-extrabold text-[#D0214F]">
                  {rejPct}%
                </div>
                <div className="text-[10px] text-[#5B6B7B]">{rejCount} Klaim</div>
              </div>
            </div>

            <div className="mt-[14px] flex items-center justify-between gap-2 rounded-[9px] bg-[#EAF0FB] px-[12px] py-[9px] text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-[#0B3A5B]">
                <Wallet className="h-3.5 w-3.5 text-[#154B6B]" />
                Total Nominal Disetujui
              </span>
              <strong className="font-extrabold tabular-nums text-[#0B3A5B]">
                {totalApprovedAmount > 0
                  ? rupiah(totalApprovedAmount)
                  : "Rp 1.428.500.000"}
              </strong>
            </div>
          </section>

          {/* Aktivitas Verifikator Terkini */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-bold text-[#0B3A5B]">
                Aktivitas Verifikator Terkini
              </h2>
              <Link
                href="/claims"
                className="text-[10.5px] font-bold text-[#154B6B] hover:underline"
              >
                Lihat Semua
              </Link>
            </header>

            <div className="mt-[12px] space-y-[9px]">
              {activities.length === 0 ? (
                <p className="py-4 text-center text-[11.5px] text-[#5B6B7B]">
                  Belum ada aktivitas verifikator terkini.
                </p>
              ) : (
                activities.slice(0, 3).map((act, idx) => {
                  const isWarn = (act.action || "").includes("REVISION");
                  return (
                    <div
                      key={`${act.subclaim_code ?? idx}-${idx}`}
                      className={`rounded-[10px] p-[11px] ${
                        isWarn ? "bg-[#FFF7EB]" : "bg-[#EFF4FC]"
                      }`}
                    >
                      <div className="flex items-start gap-[8px]">
                        <span
                          className={`mt-[1px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full ${
                            isWarn
                              ? "bg-[#FFE4C4] text-[#A8510B]"
                              : "bg-[#DCE8F9] text-[#154B6B]"
                          }`}
                        >
                          <CheckCircle2 className="h-[12px] w-[12px]" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[11px] font-extrabold ${
                                isWarn ? "text-[#A8510B]" : "text-[#0B3A5B]"
                              }`}
                            >
                              {act.subclaim_code || act.action || "Aktivitas Klaim"}
                            </span>
                            <span className="shrink-0 text-[10px] text-[#5B6B7B]">
                              {act.created_at?.includes("lalu")
                                ? act.created_at
                                : dateTime(act.created_at)}
                            </span>
                          </div>
                          <p className="mt-[3px] text-[10.5px] leading-[1.35] text-[#3E5366]">
                            {act.notes || "Keputusan verifikasi telah tercatat."}
                          </p>
                          {act.actor_name && (
                            <p className="mt-[3px] text-right text-[10px] font-medium text-[#5B6B7B]">
                              {act.actor_name}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Faskes Mitra Teraktif */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-bold text-[#0B3A5B]">
                Faskes Mitra Teraktif
              </h2>
              <PlusSquare className="h-[14px] w-[14px] text-[#5B6B7B]" />
            </header>

            <div className="mt-[12px] space-y-[9px]">
              {facilities.length === 0 ? (
                <p className="py-3 text-[11.5px] text-[#5B6B7B]">
                  Belum ada data faskes mitra.
                </p>
              ) : (
                facilities.slice(0, 4).map((f) => (
                  <div
                    key={f.hospital_name}
                    className="flex items-center justify-between gap-2 text-[11.5px]"
                  >
                    <span className="flex min-w-0 items-center gap-[7px] font-medium text-[#0B3A5B]">
                      <span className="h-[6px] w-[6px] shrink-0 rounded-full bg-[#0B3A5B]" />
                      <span className="truncate">{f.hospital_name}</span>
                    </span>
                    <strong className="shrink-0 font-extrabold text-[#0B3A5B]">
                      {f.total_claims} Klaim
                    </strong>
                  </div>
                ))
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
