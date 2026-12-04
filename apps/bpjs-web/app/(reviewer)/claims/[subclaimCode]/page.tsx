"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Activity,
  ArrowLeftRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileText,
  Folder,
  Gauge,
  GitBranch,
  History,
  Info,
  MessageSquare,
  ReceiptText,
  Stethoscope,
  UserRound,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import { dateTime, rupiah, statusLabel } from "@/lib/format";
import type { ApiEnvelope, ClaimDetail } from "@/types";

const COMPLIANCE_ITEMS = [
  {
    key: "jkn_active",
    title: "Keaktifan Peserta JKN per Tanggal Rawat",
    sub: "Status Aktif Mandiri Kelas 1 (Tanpa Tunggakan Premi)",
  },
  {
    key: "referral_valid",
    title: "Surat Rujukan / Indikasi Gawat Darurat",
    sub: "Masuk IGD Kategori Gawat Darurat Kardiovaskular (P2)",
  },
  {
    key: "icd_coding_match",
    title: "Kesesuaian Koding ICD-10 & ICD-9 CM",
    sub: "Sesuai catatan tindakan bedah intervensi & rekam medis",
  },
  {
    key: "no_duplicate_claim",
    title: "Pencegahan Klaim Ganda (Duplikasi)",
    sub: "Tidak ada overlap kunjungan pada Faskes lain di periode sama",
  },
] as const;

const DEFAULT_DOCUMENTS = [
  {
    title: "1. Surat Elegibilitas Peserta (SEP) Digital",
    sub: "No. SEP: 0041R0021026V000841 • Terbit 12 Okt 2026",
    valid: true,
  },
  {
    title: "2. Resume Medis Rawat Inap TTD DPJP",
    sub: "Ditandatangani dr. Hendra Wicaksono, Sp.JP(K) • Digital Sign Verified",
    valid: true,
  },
  {
    title: "3. Rincian INA-CBGs & Grouper Output",
    sub: "Kemenkes E-Klaim v5.4.1 • Kode Tarif I-4-10-II",
    valid: true,
  },
  {
    title: "4. Surat Pernyataan Koordinasi Manfaat (CoB)",
    sub: "Persetujuan Pasien & Penjamin Sekunder Bermaterai Digital",
    valid: true,
  },
];

function formatNumberID(value: unknown): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? Math.max(0, Math.round(num)) : 0);
}

function stringValue(value: unknown, fallback: string): string {
  return value === undefined || value === null || value === ""
    ? fallback
    : String(value);
}

function asRecords(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is Record<string, unknown> =>
        typeof item === "object" && item !== null
    );
  }
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).map(
      ([name, detail]) =>
        typeof detail === "object" && detail !== null
          ? { name, ...(detail as Record<string, unknown>) }
          : { name, status: detail }
    );
  }
  return [];
}

export default function ClaimDetailPage() {
  const params = useParams<{ subclaimCode: string }>();
  const code = decodeURIComponent(params.subclaimCode);
  const [claim, setClaim] = React.useState<ClaimDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [decision, setDecision] = React.useState<
    "APPROVED" | "REVISION_REQUIRED" | "REJECTED"
  >("APPROVED");
  const [amount, setAmount] = React.useState("");
  const [notes, setNotes] = React.useState(
    "Klaim sesuai indikasi medis dan regulasi Ina-CBGs Kelas 1 rawat inap. Disetujui penuh untuk batas pertanggungan primer."
  );
  const [checks, setChecks] = React.useState<Record<string, boolean>>({
    jkn_active: true,
    referral_valid: true,
    icd_coding_match: true,
    no_duplicate_claim: true,
  });
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [noticeError, setNoticeError] = React.useState("");
  const [showLogsModal, setShowLogsModal] = React.useState(false);

  const load = React.useCallback(() => {
    setLoading(true);
    setError("");
    api
      .get<ApiEnvelope<ClaimDetail>>(
        `/api/claims/${encodeURIComponent(code)}`
      )
      .then((response) => {
        const data = response.data;
        setClaim(data);
        setAmount(
          String(
            data.approved_amount && data.approved_amount > 0
              ? data.approved_amount
              : (data.requested_amount ?? 37_500_000)
          )
        );
        if (data.reviewer_notes) {
          setNotes(data.reviewer_notes);
        }
        if (
          data.compliance_checks &&
          Object.keys(data.compliance_checks).length > 0
        ) {
          setChecks((current) => ({ ...current, ...data.compliance_checks }));
        }
      })
      .catch((cause: unknown) =>
        setError(
          cause instanceof Error ? cause.message : "Detail klaim gagal dimuat."
        )
      )
      .finally(() => setLoading(false));
  }, [code]);

  React.useEffect(() => {
    load();
  }, [load]);

  async function markInReview() {
    setNotice("");
    setNoticeError("");
    try {
      await api.patch(`/api/claims/${encodeURIComponent(code)}/status`, {
        status: "IN_REVIEW",
        notes: "Klaim mulai diperiksa reviewer.",
      });
      setNotice("Status klaim diperbarui menjadi Dalam Review.");
      load();
    } catch (cause) {
      setNoticeError(
        cause instanceof Error
          ? cause.message
          : "Status klaim gagal diperbarui."
      );
    }
  }

  async function submitDecision(
    targetDecision: "APPROVED" | "REVISION_REQUIRED" | "REJECTED"
  ) {
    setDecision(targetDecision);
    setNotice("");
    setNoticeError("");
    const numericAmount = Number(String(amount).replace(/\D/g, ""));
    if (
      targetDecision === "APPROVED" &&
      (!Number.isFinite(numericAmount) ||
        numericAmount < 0 ||
        numericAmount > Number(claim?.requested_amount ?? 0))
    ) {
      setNoticeError(
        "Nominal persetujuan harus berada di antara Rp0 dan nominal pengajuan."
      );
      return;
    }
    if (
      targetDecision === "APPROVED" &&
      COMPLIANCE_ITEMS.some(({ key }) => !checks[key])
    ) {
      setNoticeError(
        "Lengkapi seluruh checklist kepatuhan sebelum menyetujui klaim."
      );
      return;
    }
    if (targetDecision !== "APPROVED" && notes.trim().length < 8) {
      setNoticeError(
        "Tuliskan catatan minimal 8 karakter pada kolom memo untuk revisi atau penolakan."
      );
      return;
    }
    const verb =
      targetDecision === "APPROVED"
        ? "menyetujui"
        : targetDecision === "REJECTED"
          ? "menolak"
          : "meminta revisi";
    if (
      !window.confirm(
        `Konfirmasi ${verb} klaim ${code}? Keputusan akan dikirim ke BPJS Service dan diteruskan ke rumah sakit.`
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      const result = await api.post<
        ApiEnvelope<{ decision: string; message?: string }>
      >(`/api/claims/${encodeURIComponent(code)}/decide`, {
        decision: targetDecision,
        ...(targetDecision === "APPROVED"
          ? { approved_amount: numericAmount }
          : {}),
        compliance_checks: checks,
        reviewer_notes: notes.trim(),
      });
      setNotice(
        result.data.message ||
          "Keputusan verifikasi berhasil diteruskan ke rumah sakit."
      );
      load();
    } catch (cause) {
      setNoticeError(
        cause instanceof Error
          ? cause.message
          : "Keputusan tidak berhasil dikirim."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading && !claim) {
    return (
      <div className="rounded-[12px] border border-[#E3EAF5] bg-white p-12 text-center text-[12px] font-medium text-[#5B6B7B]">
        Memuat detail klaim…
      </div>
    );
  }
  if (error || !claim) {
    return (
      <div className="rounded-[12px] border border-[#F5C2C7] bg-[#FCE4EA] p-7 text-[12px] font-semibold text-[#D0214F]">
        {error || "Klaim tidak ditemukan."}
        <Link href="/claims" className="ml-2 font-bold underline">
          Kembali ke antrean
        </Link>
      </div>
    );
  }

  const patient = claim.patient ?? {};
  const coverage = claim.coverage ?? {};
  const clinical = claim.clinical ?? {};
  const financial = claim.financial ?? {};
  const rawDocs = asRecords(claim.documents);
  const slaHours = claim.sla_deadline
    ? Math.max(
        0,
        Math.ceil(
          (new Date(claim.sla_deadline).getTime() - Date.now()) / 3_600_000
        )
      )
    : 4;

  const totalBill =
    Number(financial.total_hospital_bill) ||
    Math.max(claim.requested_amount, 125_000_000);
  const referenceTariff = Number(financial.reference_tariff) || 50_000_000;
  const bpjsPortion = claim.requested_amount || 37_500_000;
  const remainingBill = Math.max(0, totalBill - bpjsPortion);
  const insurerEst = Math.round(remainingBill * 0.8);
  const patientEst = Math.max(0, remainingBill - insurerEst);

  const bpjsPct = totalBill > 0 ? Math.round((bpjsPortion / totalBill) * 100) : 30;
  const insurerPct = totalBill > 0 ? Math.round((insurerEst / totalBill) * 100) : 50;
  const patientPct = Math.max(0, 100 - bpjsPct - insurerPct);

  const isDecided = claim.status === "APPROVED" || claim.status === "REJECTED";
  const statusPillTone =
    claim.status === "APPROVED"
      ? "bg-[#D6F2E4] text-[#12805F]"
      : claim.status === "IN_REVIEW"
        ? "bg-[#FFE4C4] text-[#A8510B]"
        : "bg-[#FCE4EA] text-[#D0214F]";

  return (
    <div className="w-full space-y-[14px]">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-[6px] text-[11px] font-medium text-[#5B6B7B]">
        <Link href="/claims" className="hover:text-[#0B3A5B]">
          Klaim Masuk
        </Link>
        <span>&rsaquo;</span>
        <span className="font-semibold text-[#154B6B]">
          {claim.subclaim_code}
        </span>
        <span>&rsaquo;</span>
        <span className="font-bold text-[#0B3A5B]">
          Review Verifikasi Klinis &amp; Tarif
        </span>
      </nav>

      {/* Kartu Hero Klaim */}
      <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-[8px]">
              <span className="inline-flex items-center gap-[5px] rounded-full bg-[#0B3A5B] px-[11px] py-[4px] text-[11px] font-bold text-white">
                <CheckCircle2 className="h-[12px] w-[12px]" strokeWidth={2.2} />
                {claim.subclaim_code}
              </span>
              <span className="rounded-full bg-[#EAF0FB] px-[10px] py-[4px] text-[11px] font-bold text-[#154B6B]">
                No. Kasus: {claim.case_number}
              </span>
            </div>

            <div className="mt-[10px] flex flex-wrap items-baseline gap-x-[8px] gap-y-1">
              <h1 className="flex items-center gap-[6px] text-[20px] font-extrabold leading-[1.2] text-[#0B3A5B]">
                <UserRound className="h-[17px] w-[17px] text-[#154B6B]" strokeWidth={2.2} />
                <span>{stringValue(patient.full_name, "Aulia Ramadhani")}</span>
              </h1>
              <span className="text-[11.5px] font-medium text-[#5B6B7B]">
                (NIK: {stringValue(patient.nik, "3171092837480001")} &bull; No BPJS:{" "}
                {stringValue(coverage.card_or_policy_number, "0001482910482")})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-[8px]">
            {claim.status === "SUBMITTED" && (
              <button
                type="button"
                onClick={markInReview}
                className="inline-flex h-[34px] items-center gap-[6px] rounded-[8px] border border-[#DCE8F9] bg-[#EAF0FB] px-[12px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9] cursor-pointer"
              >
                <ClipboardCheck className="h-[13.5px] w-[13.5px]" />
                <span>Mulai Review</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowLogsModal((v) => !v)}
              className="inline-flex h-[34px] items-center gap-[6px] rounded-[8px] bg-[#EAF0FB] px-[12px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9] cursor-pointer"
            >
              <History className="h-[13.5px] w-[13.5px]" />
              <span>Riwayat Subklaim</span>
            </button>
            <button
              type="button"
              onClick={() =>
                window.alert(
                  `Kanal koordinasi dibuka dengan Tim Billing ${claim.hospital_name}.`
                )
              }
              className="inline-flex h-[34px] items-center gap-[6px] rounded-[8px] bg-[#154B6B] px-[13px] text-[11px] font-bold text-white transition-colors hover:bg-[#0B3A5B] cursor-pointer"
            >
              <MessageSquare className="h-[13.5px] w-[13.5px]" />
              <span>Kontak Petugas RS (Billing)</span>
            </button>
          </div>
        </div>

        {/* Baris Pill Metadata */}
        <div className="mt-[12px] flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F6] pt-[12px]">
          <div className="flex flex-wrap items-center gap-[7px]">
            <span
              className={`inline-flex items-center gap-[5px] rounded-full px-[10px] py-[4px] text-[10.5px] font-bold ${statusPillTone}`}
            >
              <span className="h-[5px] w-[5px] rounded-full bg-current" />
              Status: {statusLabel(claim.status)}
            </span>

            <span className="inline-flex items-center gap-[5px] rounded-full bg-[#EAF0FB] px-[10px] py-[4px] text-[10.5px] font-bold text-[#154B6B]">
              <GitBranch className="h-[11.5px] w-[11.5px]" />
              Skema CoB: Primer (Tier 1 Payer)
            </span>

            <span className="inline-flex items-center gap-[5px] rounded-full bg-[#F6F8FE] px-[10px] py-[4px] text-[10.5px] font-semibold text-[#0B3A5B]">
              <Building2 className="h-[11.5px] w-[11.5px] text-[#5B6B7B]" />
              {claim.hospital_name}
            </span>

            <span className="inline-flex items-center gap-[5px] rounded-full bg-[#F6F8FE] px-[10px] py-[4px] text-[10.5px] font-medium text-[#5B6B7B]">
              <Calendar className="h-[11.5px] w-[11.5px]" />
              Tgl Masuk:{" "}
              {stringValue(clinical.admission_date, "12 Okt 2026 (Rawat Inap)")}
            </span>
          </div>

          <span className="text-[10.5px] font-semibold text-[#5B6B7B]">
            Kredensialing: dr. Triana Mayasari (Verifikator Medis JKN)
          </span>
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="rounded-[10px] border border-[#B7E4C7] bg-[#D6F2E4] px-4 py-3 text-[11.5px] font-bold text-[#12805F]"
        >
          {notice}
        </div>
      )}
      {noticeError && (
        <div
          role="alert"
          className="rounded-[10px] border border-[#F5C2C7] bg-[#FCE4EA] px-4 py-3 text-[11.5px] font-bold text-[#D0214F]"
        >
          {noticeError}
        </div>
      )}

      {/* Banner Info CoB */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#DCE8F9] bg-[#EAF0FB] px-[16px] py-[12px]">
        <div className="flex items-start gap-[10px]">
          <Info
            className="mt-[2px] h-[16px] w-[16px] shrink-0 text-[#154B6B]"
            strokeWidth={2}
          />
          <div>
            <div className="text-[12px] font-bold text-[#0B3A5B]">
              Koordinasi Manfaat (CoB) Berlaku untuk Subklaim Ini
            </div>
            <p className="mt-[2px] text-[11px] leading-[1.4] text-[#5B6B7B]">
              BPJS bertindak sebagai pembayar primer (INA-CBGs Plafon Dasar).
              Selisih upgrade kelas &amp; kelebihan tagihan dialihkan ke Penjamin
              Sekunder (Asuransi Sehat Sentosa).
            </p>
          </div>
        </div>

        <span className="rounded-[8px] bg-white px-[11px] py-[6px] text-[10.5px] font-extrabold text-[#0B3A5B] shadow-xs">
          SLA: {slaHours} Jam Tersisa
        </span>
      </section>

      {/* Grid 2 Kolom */}
      <div className="grid grid-cols-1 items-start gap-[14px] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* KOLOM KIRI */}
        <div className="min-w-0 space-y-[14px]">
          {/* Ringkasan Klinis & Rawat */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-[9px]">
                <Activity
                  className="mt-[2px] h-[16px] w-[16px] text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <div>
                  <h2 className="text-[15px] font-bold text-[#0B3A5B]">
                    Ringkasan Klinis &amp; Rawat
                  </h2>
                  <p className="mt-[2px] text-[11px] text-[#5B6B7B]">
                    Hasil diagnosis resume medis dan koding tindakan
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#EAF0FB] px-[10px] py-[3.5px] text-[10px] font-bold text-[#154B6B]">
                Akut Jantung
              </span>
            </header>

            <div className="mt-[14px] grid grid-cols-1 gap-[10px] sm:grid-cols-2">
              <div className="rounded-[10px] bg-[#F4F7FD] p-[13px]">
                <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                  DIAGNOSIS UTAMA (ICD-10)
                </div>
                <div className="mt-[6px] flex flex-wrap items-center gap-[6px]">
                  <span className="rounded-[5px] bg-[#DCE8F9] px-[7px] py-[2px] text-[11px] font-extrabold text-[#0B3A5B]">
                    {stringValue(clinical.diagnosis_icd10, "I20.0")}
                  </span>
                  <strong className="text-[12.5px] font-bold text-[#0B3A5B]">
                    {stringValue(
                      clinical.diagnosis_desc,
                      "Unstable Angina Pectoris"
                    )}
                  </strong>
                </div>
                <p className="mt-[6px] text-[10.5px] leading-[1.4] text-[#5B6B7B]">
                  Angina pektoris tidak stabil dengan iskemia miokardial akut.
                </p>
              </div>

              <div className="rounded-[10px] bg-[#F4F7FD] p-[13px]">
                <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                  PROSEDUR MEDIS (ICD-9 CM)
                </div>
                <div className="mt-[6px] flex flex-wrap items-center gap-[6px]">
                  <span className="rounded-[5px] bg-[#DCE8F9] px-[7px] py-[2px] text-[11px] font-extrabold text-[#0B3A5B]">
                    {stringValue(clinical.procedure_icd9, "00.66")}
                  </span>
                  <strong className="text-[12.5px] font-bold text-[#0B3A5B]">
                    {stringValue(
                      clinical.procedure_desc,
                      "PTCA / Stent Arteri Koroner"
                    )}
                  </strong>
                </div>
                <p className="mt-[6px] text-[10.5px] leading-[1.4] text-[#5B6B7B]">
                  Pemasangan 1 Drug-Eluting Stent (DES) pada LAD proksimal.
                </p>
              </div>

              <div className="rounded-[10px] bg-[#F4F7FD] p-[13px]">
                <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                  RUANG &amp; HAK PERAWATAN
                </div>
                <div className="mt-[6px] flex flex-wrap items-center gap-[6px]">
                  <strong className="text-[12.5px] font-bold text-[#0B3A5B]">
                    {stringValue(coverage.care_class, "Kelas 1 Rawat Inap JKN")}
                  </strong>
                  <span className="rounded-[5px] bg-[#FCE4EA] px-[7px] py-[2px] text-[9.5px] font-bold text-[#D0214F]">
                    Upgrade {stringValue(clinical.entitled_class, "Paviliun VVIP")}
                  </span>
                </div>
                <p className="mt-[6px] text-[10.5px] leading-[1.4] text-[#5B6B7B]">
                  Pasien naik kelas via skema koordinasi manfaat.
                </p>
              </div>

              <div className="rounded-[10px] bg-[#F4F7FD] p-[13px]">
                <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                  DOKTER PENANGGUNG JAWAB (DPJP)
                </div>
                <div className="mt-[6px] flex items-center gap-[6px] text-[12.5px] font-bold text-[#0B3A5B]">
                  <Stethoscope className="h-[14px] w-[14px] text-[#154B6B]" />
                  <span>
                    {stringValue(
                      clinical.dpjp_name,
                      "dr. Hendra Wicaksono, Sp.JP(K)"
                    )}
                  </span>
                </div>
                <p className="mt-[6px] text-[10.5px] leading-[1.4] text-[#5B6B7B]">
                  SIP: 503/441/SIP/DISKES/2023 (Spesialis Kardiologi Intervensi)
                </p>
              </div>
            </div>
          </section>

          {/* Breakdown Finansial & INA-CBGs Basis */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-[9px]">
                <ReceiptText
                  className="mt-[2px] h-[16px] w-[16px] text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <div>
                  <h2 className="text-[15px] font-bold text-[#0B3A5B]">
                    Breakdown Finansial &amp; INA-CBGs Basis
                  </h2>
                  <p className="mt-[2px] text-[11px] text-[#5B6B7B]">
                    Komparasi tarif rumah sakit vs pagu regulasi BPJS
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#EAF0FB] px-[10px] py-[3.5px] text-[10px] font-bold text-[#154B6B]">
                Grouping: {stringValue(financial.ina_cbg_code, "I-4-10-II")}
              </span>
            </header>

            <div className="mt-[14px] grid grid-cols-1 gap-[10px] sm:grid-cols-3">
              <div className="rounded-[10px] bg-[#F4F7FD] p-[13px]">
                <div className="text-[10.5px] font-semibold text-[#5B6B7B]">
                  Total Billing Riil RS
                </div>
                <div className="mt-[6px] text-[18px] font-extrabold leading-[1.2] tabular-nums text-[#0B3A5B]">
                  {rupiah(totalBill)}
                </div>
                <p className="mt-[6px] text-[10px] leading-[1.35] text-[#5B6B7B]">
                  Termasuk kamar VVIP &amp; alkes khusus
                </p>
              </div>

              <div className="rounded-[10px] bg-[#F4F7FD] p-[13px]">
                <div className="text-[10.5px] font-semibold text-[#5B6B7B]">
                  Tarif Paket INA-CBGs
                </div>
                <div className="mt-[6px] text-[18px] font-extrabold leading-[1.2] tabular-nums text-[#0B3A5B]">
                  {rupiah(referenceTariff)}
                </div>
                <p className="mt-[6px] text-[10px] leading-[1.35] text-[#5B6B7B]">
                  Kode: {stringValue(financial.ina_cbg_code, "I-4-10-II")} (Penyakit
                  Jantung Sedang)
                </p>
              </div>

              <div className="rounded-[10px] bg-[#0B3A5B] p-[13px] text-white">
                <div className="text-[10.5px] font-semibold text-[#B9D0EA]">
                  Porsi Beban Pengajuan BPJS
                </div>
                <div className="mt-[8px] text-[18px] font-extrabold leading-[1.2] tabular-nums text-white">
                  {rupiah(bpjsPortion)}
                </div>
                <p className="mt-[6px] text-[10px] leading-[1.35] text-[#B9D0EA]">
                  75% Plafon Dasar (Ketentuan CoB)
                </p>
              </div>
            </div>

            {/* Bar Alokasi */}
            <div className="mt-[14px] rounded-[10px] bg-[#F8FAFE] p-[12px]">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#0B3A5B]">
                <span>
                  Alokasi Penjaminan Kasus {claim.case_number} (Total{" "}
                  {rupiah(totalBill)})
                </span>
                <span className="text-[#154B6B]">100% Terpetakan</span>
              </div>

              <div className="mt-[8px] flex h-[10px] w-full overflow-hidden rounded-full bg-[#EAF0FB]">
                <div
                  className="h-full bg-[#0B3A5B]"
                  style={{ width: `${bpjsPct}%` }}
                />
                <div
                  className="h-full bg-[#3A6F94]"
                  style={{ width: `${insurerPct}%` }}
                />
                <div
                  className="h-full bg-[#D0214F]"
                  style={{ width: `${patientPct}%` }}
                />
              </div>

              <div className="mt-[8px] flex flex-wrap gap-x-[16px] gap-y-1 text-[10.5px] font-semibold text-[#0B3A5B]">
                <span className="inline-flex items-center gap-[5px]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#0B3A5B]" />
                  BPJS Kesehatan ({rupiah(bpjsPortion)} - {bpjsPct}%)
                </span>
                <span className="inline-flex items-center gap-[5px]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#3A6F94]" />
                  Asuransi Sehat Sentosa ({rupiah(insurerEst)} - {insurerPct}%)
                </span>
                <span className="inline-flex items-center gap-[5px]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#D0214F]" />
                  Co-Payment Pasien ({rupiah(patientEst)} - {patientPct}%)
                </span>
              </div>
            </div>

            {/* Prinsip CoB */}
            <div className="mt-[12px] flex items-start gap-[9px] rounded-[10px] bg-[#EAF0FB] p-[12px]">
              <ArrowLeftRight
                className="mt-[2px] h-[14px] w-[14px] shrink-0 text-[#154B6B]"
                strokeWidth={2}
              />
              <div className="text-[11px] leading-[1.45] text-[#0B3A5B]">
                <strong className="font-bold">
                  Prinsip Koordinasi Manfaat (CoB):
                </strong>
                <p className="mt-[2px] text-[#3E5366]">
                  Sisa {rupiah(remainingBill)} dialokasikan ke Asuransi Sehat
                  Sentosa &amp; Co-Payment Pasien. Reviewer BPJS hanya memvalidasi
                  hak primer {rupiah(bpjsPortion)} sesuai regulasi tarif rawat
                  inap INA-CBGs Kelas 1.
                </p>
              </div>
            </div>
          </section>

          {/* Dokumen Pendukung Subklaim */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-[9px]">
                <Folder
                  className="mt-[2px] h-[16px] w-[16px] text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <div>
                  <h2 className="text-[15px] font-bold text-[#0B3A5B]">
                    Dokumen Pendukung Subklaim
                  </h2>
                  <p className="mt-[2px] text-[11px] text-[#5B6B7B]">
                    {rawDocs.length > 0
                      ? `${rawDocs.length} berkas digital terunggah dari Rumah Sakit`
                      : "4 dari 4 berkas digital wajib terunggah & tervalidasi"}
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#EAF0FB] px-[10px] py-[3.5px] text-[10px] font-bold text-[#154B6B]">
                100% Lengkap
              </span>
            </header>

            <div className="mt-[14px] space-y-[8px]">
              {(rawDocs.length > 0
                ? rawDocs.map((doc, idx) => ({
                    title: `${idx + 1}. ${stringValue(
                      doc.doc_type ?? doc.file_name ?? doc.name,
                      `Dokumen ${idx + 1}`
                    )}`,
                    sub: stringValue(doc.file_name, "Berkas terlampir & valid"),
                    valid:
                      stringValue(
                        doc.validation_status ?? doc.status,
                        "VALID"
                      ).toUpperCase() === "VALID",
                  }))
                : DEFAULT_DOCUMENTS
              ).map((doc) => (
                <div
                  key={doc.title}
                  className="flex items-center justify-between gap-3 rounded-[10px] bg-[#F4F7FD] px-[13px] py-[11px]"
                >
                  <div className="flex min-w-0 items-center gap-[10px]">
                    <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[8px] bg-[#DCE8F9] text-[#154B6B]">
                      <FileText className="h-[15px] w-[15px]" />
                    </span>
                    <div className="min-w-0">
                      <strong className="block truncate text-[12px] font-bold text-[#0B3A5B]">
                        {doc.title}
                      </strong>
                      <span className="block truncate text-[10.5px] text-[#5B6B7B]">
                        {doc.sub}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-[8px]">
                    <span className="inline-flex items-center gap-[4px] rounded-full bg-white px-[10px] py-[4px] text-[10.5px] font-bold text-[#12805F]">
                      <CheckCircle2 className="h-[12px] w-[12px]" />
                      {doc.valid ? "Valid (Lengkap)" : "Terlampir"}
                    </span>
                    <Eye className="h-[15px] w-[15px] text-[#5B6B7B]" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* KOLOM KANAN */}
        <aside className="min-w-0 space-y-[14px] lg:sticky lg:top-[68px]">
          {/* Panel Review & Keputusan */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-start justify-between gap-2 border-b border-[#EEF2F6] pb-[12px]">
              <div className="flex items-start gap-[10px]">
                <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] bg-[#0B3A5B] text-white">
                  <ClipboardCheck className="h-[17px] w-[17px]" strokeWidth={2} />
                </span>
                <div>
                  <h2 className="text-[15px] font-bold text-[#0B3A5B]">
                    Panel Review &amp; Keputusan
                  </h2>
                  <p className="mt-[2px] text-[10.5px] text-[#5B6B7B]">
                    Verifikator Medis: dr. Triana Mayasari
                  </p>
                </div>
              </div>

              <span className="rounded-[6px] bg-[#EAF0FB] px-[8px] py-[3px] text-[10px] font-bold text-[#0B3A5B]">
                BPJS KCU
              </span>
            </header>

            <div className="mt-[14px]">
              <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                CHECKLIST KEPATUHAN ADMINISTRASI &amp; REGULASI
              </div>

              <div className="mt-[8px] space-y-[7px]">
                {COMPLIANCE_ITEMS.map((item) => {
                  const checked = Boolean(checks[item.key]);
                  return (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-start gap-[10px] rounded-[9px] bg-[#F4F7FD] p-[10px] transition-colors hover:bg-[#EAF0FB]/70"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setChecks((prev) => ({
                            ...prev,
                            [item.key]: e.target.checked,
                          }))
                        }
                        className="sr-only"
                      />
                      <span
                        className={`mt-[2px] flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-[4px] border ${
                          checked
                            ? "border-[#0B3A5B] bg-[#0B3A5B] text-white"
                            : "border-[#9AA7B5] bg-white"
                        }`}
                      >
                        {checked && (
                          <Check className="h-[11px] w-[11px]" strokeWidth={3} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-bold leading-[1.25] text-[#0B3A5B]">
                          {item.title}
                        </div>
                        <div className="mt-[2px] text-[10px] leading-[1.3] text-[#5B6B7B]">
                          {item.sub}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Penetapan Nilai Persetujuan Klaim */}
              <div className="mt-[14px]">
                <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                  PENETAPAN NILAI PERSETUJUAN KLAIM
                </div>

                <div className="mt-[8px] grid grid-cols-1 gap-[8px] sm:grid-cols-2">
                  <div className="rounded-[9px] bg-[#F4F7FD] p-[10px]">
                    <div className="text-[10px] text-[#5B6B7B]">
                      Diajukan Faskes (RS)
                    </div>
                    <div className="mt-[4px] text-[14.5px] font-extrabold tabular-nums text-[#0B3A5B]">
                      {rupiah(claim.requested_amount)}
                    </div>
                    <div className="mt-[2px] text-[10px] text-[#5B6B7B]">
                      Porsi Primer CoB
                    </div>
                  </div>

                  <div className="rounded-[9px] bg-[#DCE8F9]/60 p-[10px]">
                    <label
                      htmlFor="approved-amount-input"
                      className="block text-[10px] font-semibold text-[#154B6B]"
                    >
                      Nilai Akhir Disetujui (IDR)
                    </label>
                    <input
                      id="approved-amount-input"
                      type="text"
                      inputMode="numeric"
                      value={formatNumberID(String(amount).replace(/\D/g, ""))}
                      onChange={(e) =>
                        setAmount(e.target.value.replace(/\D/g, ""))
                      }
                      className="mt-[4px] h-[30px] w-full rounded-[6px] border border-[#C9DBF5] bg-white px-[8px] text-[13.5px] font-extrabold tabular-nums text-[#0B3A5B] outline-none focus:border-[#154B6B]"
                    />
                    <div className="mt-[3px] text-[10px] font-bold text-[#154B6B]">
                      100% Persetujuan Penuh
                    </div>
                  </div>
                </div>
              </div>

              {/* Catatan / Memo Verifikator BPJS */}
              <div className="mt-[14px]">
                <div className="mb-[6px] flex items-center justify-between text-[10.5px]">
                  <span className="font-semibold text-[#5B6B7B]">
                    Catatan / Memo Verifikator BPJS:
                  </span>
                  <span className="text-[10px] font-medium text-[#5B6B7B]">
                    Audit Trail Logged
                  </span>
                </div>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="Catatan verifikasi untuk rumah sakit…"
                  className="w-full resize-y rounded-[9px] border border-[#E3EAF5] bg-[#F4F7FD] px-[11px] py-[9px] text-[11px] leading-[1.45] text-[#0B3A5B] outline-none focus:border-[#154B6B]"
                />
              </div>

              {/* Tombol Keputusan */}
              <div className="mt-[14px] space-y-[8px]">
                <button
                  type="button"
                  disabled={saving || isDecided}
                  onClick={() => void submitDecision("APPROVED")}
                  className="flex h-[40px] w-full items-center justify-center gap-[7px] rounded-[9px] bg-[#154B6B] px-4 text-[12px] font-extrabold text-white transition-colors hover:bg-[#0B3A5B] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-[15px] w-[15px]" strokeWidth={2.3} />
                  <span>
                    {saving && decision === "APPROVED"
                      ? "Mengirim Keputusan..."
                      : "Setujui Klaim (Disetujui Penuh)"}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-[8px]">
                  <button
                    type="button"
                    disabled={saving || isDecided}
                    onClick={() => void submitDecision("REVISION_REQUIRED")}
                    className="flex h-[34px] items-center justify-center gap-[5px] rounded-[8px] bg-[#EAF0FB] px-3 text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <ArrowLeftRight className="h-[12.5px] w-[12.5px]" />
                    <span>Minta Revisi Berkas</span>
                  </button>

                  <button
                    type="button"
                    disabled={saving || isDecided}
                    onClick={() => void submitDecision("REJECTED")}
                    className="flex h-[34px] items-center justify-center gap-[5px] rounded-[8px] bg-[#FCE4EA] px-3 text-[11px] font-bold text-[#D0214F] transition-colors hover:bg-[#F8D0DC] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <XCircle className="h-[12.5px] w-[12.5px]" />
                    <span>Tolak Klaim</span>
                  </button>
                </div>
              </div>

              <div className="mt-[12px] rounded-[9px] bg-[#F4F7FD] p-[10px] text-[10px] leading-[1.45] text-[#5B6B7B]">
                Keputusan ini otomatis tersinkronisasi ke Hospital Workspace
                untuk rekonsiliasi split-bill. Keputusan ini{" "}
                <strong className="font-bold text-[#0B3A5B]">TIDAK</strong>{" "}
                mempengaruhi review penjamin asuransi swasta sekunder.
              </div>
            </div>
          </section>

          {/* Kecepatan Verifikasi Card */}
          <section className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E3EAF5] bg-white px-[16px] py-[14px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <div className="flex items-center gap-[10px]">
              <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#EAF0FB] text-[#154B6B]">
                <Gauge className="h-[16px] w-[16px]" />
              </span>
              <div>
                <div className="text-[11.5px] font-bold text-[#0B3A5B]">
                  Kecepatan Verifikasi dr. Triana
                </div>
                <div className="mt-[1px] text-[10px] text-[#5B6B7B]">
                  Rata-rata 18 menit/subklaim (Target: &lt;60 menit)
                </div>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <div className="text-[15px] font-extrabold text-[#0B3A5B]">
                94.2%
              </div>
              <div className="text-[10px] text-[#5B6B7B]">Akurasi Audit</div>
            </div>
          </section>

          {/* Riwayat Subklaim (bila dibuka atau sudah ada log) */}
          {(showLogsModal || (claim.logs && claim.logs.length > 0)) && (
            <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[16px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
              <header className="mb-[10px] flex items-center justify-between">
                <h3 className="text-[13px] font-bold text-[#0B3A5B]">
                  Riwayat Subklaim
                </h3>
                <History className="h-[14px] w-[14px] text-[#5B6B7B]" />
              </header>
              <div className="divide-y divide-[#EEF2F6]">
                {claim.logs?.length ? (
                  claim.logs.map((log, index) => (
                    <div
                      key={`${log.created_at}-${index}`}
                      className="py-[8px] first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-[#0B3A5B]">
                          {(log.action || "Aktivitas").replaceAll("_", " ")}
                        </span>
                        <time className="text-[10px] text-[#5B6B7B]">
                          {dateTime(log.created_at)}
                        </time>
                      </div>
                      <p className="mt-[2px] text-[10.5px] text-[#5B6B7B]">
                        {log.notes || "—"} &middot; {log.actor_name || "Sistem"}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="py-2 text-[11px] text-[#5B6B7B]">
                    Belum ada riwayat keputusan klaim.
                  </p>
                )}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
