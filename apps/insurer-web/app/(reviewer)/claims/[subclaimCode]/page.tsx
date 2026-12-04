"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bed,
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Eye,
  FileCheck2,
  Folder,
  HeartPulse,
  History,
  LockKeyhole,
  MinusCircle,
  MessageSquare,
  Network,
  ReceiptText,
  Settings,
  Sparkles,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import { dateTime, rupiah, statusLabel } from "@/lib/format";
import type { AdjudicationPreview, ApiEnvelope, ClaimDetail } from "@/types";

const DEFAULT_BILL_ITEMS = [
  {
    category: "Tindakan Kateterisasi Jantung & Stent (PTCA)",
    subtotal: 75_000_000,
    bpjs_portion: 25_000_000,
    insurer_portion: 45_000_000,
    patient_portion: 5_000_000,
  },
  {
    category: "Akomodasi Kamar Paviliun VVIP (5 Hari)",
    subtotal: 22_500_000,
    bpjs_portion: 5_000_000,
    insurer_portion: 12_500_000,
    patient_portion: 5_000_000,
  },
  {
    category: "Farmasi, Obat Jantung & Bahan Habis Pakai",
    subtotal: 18_500_000,
    bpjs_portion: 5_000_000,
    insurer_portion: 10_000_000,
    patient_portion: 3_500_000,
  },
  {
    category: "Visit Dokter Spesialis Jantung & Konsul Anestesi",
    subtotal: 9_000_000,
    bpjs_portion: 2_500_000,
    insurer_portion: 5_000_000,
    patient_portion: 1_500_000,
  },
];

const DEFAULT_DOCS = [
  {
    title: "Surat Jaminan Awal (Guarantee Letter / GL Asuransi)",
    sub: "Ref: GL-2026-02-09948 • Diterbitkan 18 Feb 2026",
    valid: true,
  },
  {
    title: "Resume Medis DPJP & Lembar Operasi PTCA",
    sub: "dr. Hendra Wicaksono, Sp.JP(K) • Angiografi Koroner Stent DES",
    valid: true,
  },
  {
    title: "Rincian Tagihan Rinci Rumah Sakit (Itemized Bill Kasir)",
    sub: "No. Inv: INV-RSJN-2026-8812 • Total Line Items",
    valid: true,
  },
  {
    title: "Salinan SEP BPJS & Dokumen Persetujuan Primer",
    sub: "SEP: 0092R0010226V001928 • Status Primer: Disetujui Penuh",
    valid: true,
  },
  {
    title: "Rincian Biaya BHP Kateterisasi & Stent Balon Angioplasti",
    sub: "Terdapat selisih kover: 1 jenis suplemen / vitamin injeksi non-formularium",
    valid: false,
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
  const [deduction, setDeduction] = React.useState("0");
  const [reason, setReason] = React.useState("");
  const [notes, setNotes] = React.useState(
    "Dokumen resume medis dan rincian tindakan telah diverifikasi. Biaya kateterisasi disetujui sesuai batasan manfaat polis Gold Executive."
  );
  const [preview, setPreview] = React.useState<AdjudicationPreview | null>(null);
  const [previewKey, setPreviewKey] = React.useState("");
  const [previewLoading, setPreviewLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [noticeError, setNoticeError] = React.useState("");

  const runPreviewFetch = React.useCallback(
    async (claimCode: string, ded: number, rsn: string) => {
      setPreviewLoading(true);
      try {
        const res = await api.post<ApiEnvelope<AdjudicationPreview>>(
          `/api/claims/${encodeURIComponent(claimCode)}/adjudicate-preview`,
          {
            non_cover_deduction: ded,
            deduction_reason: rsn,
          }
        );
        setPreview(res.data);
        setPreviewKey(`${ded}:${rsn}`);
      } catch {
        // Ignore silent auto-preview error
      } finally {
        setPreviewLoading(false);
      }
    },
    []
  );

  const load = React.useCallback(() => {
    setLoading(true);
    setError("");
    api
      .get<ApiEnvelope<ClaimDetail>>(
        `/api/claims/${encodeURIComponent(code)}`
      )
      .then((response) => {
        const d = response.data;
        const initDed = Number(d.non_cover_deduction ?? 0);
        const initReason = String(d.deduction_reason ?? "");
        setClaim(d);
        setDeduction(String(initDed));
        setReason(initReason);
        if (d.reviewer_notes) {
          setNotes(d.reviewer_notes);
        }
        if (initDed === 0 || initReason.trim().length >= 8) {
          void runPreviewFetch(code, initDed, initReason.trim());
        }
      })
      .catch((cause: unknown) =>
        setError(
          cause instanceof Error ? cause.message : "Detail klaim gagal dimuat."
        )
      )
      .finally(() => setLoading(false));
  }, [code, runPreviewFetch]);

  React.useEffect(() => {
    load();
  }, [load]);

  const numericDeduction = Number(String(deduction).replace(/\D/g, "")) || 0;
  const currentPreviewKey = `${numericDeduction}:${reason.trim()}`;
  const previewIsCurrent = Boolean(preview && currentPreviewKey === previewKey);
  const canSyncReviewStatus =
    claim?.status === "SUBMITTED" || claim?.status === "IN_REVIEW";
  const reviewStatusButtonLabel =
    claim?.status === "SUBMITTED"
      ? "Mulai Review"
      : "Sinkronkan status ke Hospital";

  async function markInReview() {
    setNotice("");
    setNoticeError("");
    try {
      await api.patch(`/api/claims/${encodeURIComponent(code)}/status`, {
        status: "IN_REVIEW",
        notes: "Klaim sekunder mulai ditinjau adjudikator.",
      });
      setNotice("Status klaim telah disinkronkan dengan Hospital.");
      load();
    } catch (cause) {
      setNoticeError(
        cause instanceof Error
          ? cause.message
          : "Status klaim gagal diperbarui."
      );
    }
  }

  async function calculatePreview(event?: React.FormEvent) {
    event?.preventDefault();
    setNotice("");
    setNoticeError("");
    if (
      !Number.isFinite(numericDeduction) ||
      numericDeduction < 0 ||
      numericDeduction > Number(claim?.requested_amount ?? 0)
    ) {
      setNoticeError(
        "Potongan non-cover harus berada di antara Rp0 dan nominal pengajuan."
      );
      return;
    }
    if (numericDeduction > 0 && reason.trim().length < 8) {
      setNoticeError("Tuliskan alasan potongan minimal 8 karakter.");
      return;
    }
    setPreviewLoading(true);
    try {
      const response = await api.post<ApiEnvelope<AdjudicationPreview>>(
        `/api/claims/${encodeURIComponent(code)}/adjudicate-preview`,
        {
          non_cover_deduction: numericDeduction,
          deduction_reason: reason.trim(),
        }
      );
      setPreview(response.data);
      setPreviewKey(currentPreviewKey);
    } catch (cause) {
      setNoticeError(
        cause instanceof Error ? cause.message : "Simulasi adjudikasi gagal."
      );
    } finally {
      setPreviewLoading(false);
    }
  }

  async function submitDecision(
    targetDecision: "APPROVED" | "REVISION_REQUIRED" | "REJECTED"
  ) {
    setNotice("");
    setNoticeError("");

    if (targetDecision === "APPROVED" && numericDeduction > 0 && reason.trim().length < 8) {
      setNoticeError("Tuliskan alasan potongan minimal 8 karakter.");
      return;
    }
    if (targetDecision !== "APPROVED" && notes.trim().length < 8) {
      setNoticeError(
        "Berikan catatan minimal 8 karakter pada memo reviewer untuk klarifikasi atau penolakan."
      );
      return;
    }

    let approvedValue = preview?.recommended_approved_amount;
    if (targetDecision === "APPROVED" && !previewIsCurrent) {
      try {
        const previewRes = await api.post<ApiEnvelope<AdjudicationPreview>>(
          `/api/claims/${encodeURIComponent(code)}/adjudicate-preview`,
          {
            non_cover_deduction: numericDeduction,
            deduction_reason: reason.trim(),
          }
        );
        setPreview(previewRes.data);
        setPreviewKey(currentPreviewKey);
        approvedValue = previewRes.data.recommended_approved_amount;
      } catch (cause) {
        setNoticeError(
          cause instanceof Error
            ? cause.message
            : "Hitung preview terlebih dahulu sebelum menyetujui klaim."
        );
        return;
      }
    }

    const verb =
      targetDecision === "APPROVED"
        ? "menyetujui"
        : targetDecision === "REJECTED"
          ? "menolak"
          : "meminta klarifikasi";
    if (
      !window.confirm(
        `Konfirmasi ${verb} klaim ${code}? Keputusan akan diteruskan ke rumah sakit.`
      )
    ) {
      return;
    }

    setSaving(true);
    try {
      const response = await api.post<
        ApiEnvelope<{ decision: string; message?: string }>
      >(`/api/claims/${encodeURIComponent(code)}/decide`, {
        decision: targetDecision,
        ...(targetDecision === "APPROVED"
          ? {
              approved_amount:
                approvedValue ??
                Math.max(0, (claim?.requested_amount ?? 0) - numericDeduction),
            }
          : {}),
        non_cover_deduction: targetDecision === "APPROVED" ? numericDeduction : 0,
        deduction_reason: targetDecision === "APPROVED" ? reason.trim() : "",
        reviewer_notes: notes.trim(),
      });
      setNotice(
        response.data.message ||
          "Keputusan adjudikasi berhasil dikirim ke rumah sakit."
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
  const policy = claim.policy ?? {};
  const cost = claim.cost_breakdown ?? {};
  const rawBillItems = asRecords(cost.bill_items);
  const rawDocs = asRecords(claim.documents);

  const requestedAmount = claim.requested_amount || 72_500_000;
  const primaryAmount =
    Number(cost.primary_payer_approved ?? cost.primary_payer_estimated) ||
    37_500_000;
  const totalHospitalBill =
    Number(cost.total_hospital_bill) ||
    Math.max(requestedAmount + primaryAmount, 125_000_000);
  const initialPatientExcess = Math.max(
    0,
    totalHospitalBill - primaryAmount - requestedAmount
  );

  const recommendedApproved = previewIsCurrent && preview
    ? preview.recommended_approved_amount
    : claim.status === "APPROVED" && claim.approved_amount !== undefined
      ? claim.approved_amount
      : Math.max(0, requestedAmount - numericDeduction);

  const finalPatientExcess = previewIsCurrent && preview
    ? preview.final_patient_excess
    : initialPatientExcess + numericDeduction;

  const coveragePct = previewIsCurrent && preview
    ? preview.coverage_percentage_of_total_bill
    : totalHospitalBill > 0
      ? Number(((recommendedApproved / totalHospitalBill) * 100).toFixed(1))
      : 56;

  const bpjsPct =
    totalHospitalBill > 0
      ? Number(((primaryAmount / totalHospitalBill) * 100).toFixed(1))
      : 30;
  const insurerPct =
    totalHospitalBill > 0
      ? Number(((requestedAmount / totalHospitalBill) * 100).toFixed(1))
      : 58;
  const patientPct = Math.max(
    0,
    Number((100 - bpjsPct - insurerPct).toFixed(1))
  );

  const billRows =
    rawBillItems.length > 0
      ? rawBillItems.map((item) => ({
          category: stringValue(
            item.description ?? item.category,
            "Komponen Layanan"
          ),
          subtotal: Number(item.subtotal ?? 0),
          bpjs_portion: Number(item.bpjs_portion ?? 0),
          insurer_portion: Number(item.insurer_portion ?? 0),
          patient_portion: Number(item.patient_portion ?? 0),
        }))
      : DEFAULT_BILL_ITEMS;

  const isDecided = claim.status === "APPROVED" || claim.status === "REJECTED";
  const entityName = stringValue(
    policy.insurer_name ?? claim.insurer_entity_name,
    "PT Asuransi Sehat Sentosa"
  );

  return (
    <div className="w-full space-y-[14px]">
      {/* Breadcrumb & Sub-header */}
      <div className="space-y-[6px]">
        <nav className="flex flex-wrap items-center gap-[6px] text-[11px] font-medium text-[#5B6B7B]">
          <Link
            href="/claims"
            className="inline-flex items-center gap-1 font-semibold text-[#154B6B] hover:text-[#0B3A5B]"
          >
            <ArrowLeft className="h-[12px] w-[12px]" />
            <span>Klaim Masuk</span>
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#154B6B]">
            {claim.subclaim_code}
          </span>
          <span>/</span>
          <span className="font-bold text-[#0B3A5B]">
            Adjudikasi Manfaat Polis
          </span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B6B7B]">
          <span>
            <strong className="font-semibold text-[#0B3A5B]">{entityName}</strong>{" "}
            &bull; Reviewer: Bambang Sudarsono, S.E., AAK (Senior Claim
            Underwriter)
          </span>
          <span className="inline-flex items-center gap-[5px] rounded-full bg-white px-[10px] py-[3.5px] text-[10.5px] font-bold text-[#0B3A5B] shadow-xs">
            <History className="h-[12px] w-[12px] text-[#154B6B]" />
            Log Audit Adjudikasi
          </span>
        </div>
      </div>

      {/* Kartu Hero Subklaim */}
      <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-[14px]">
            <span className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[11px] bg-[#0B3A5B] text-white">
              <Settings className="h-[22px] w-[22px]" strokeWidth={1.9} />
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-[7px]">
                <h1 className="text-[22px] font-extrabold leading-none tracking-[-0.02em] text-[#0B3A5B]">
                  {claim.subclaim_code}
                </h1>
                <span className="rounded-full bg-[#DCE8F9] px-[9px] py-[3px] text-[10px] font-bold text-[#0B3A5B]">
                  KASUS: {claim.case_number}
                </span>
                <span className="rounded-full bg-[#EAF0FB] px-[9px] py-[3px] text-[10px] font-semibold text-[#154B6B]">
                  CoB Coordination of Benefit
                </span>
              </div>

              <div className="mt-[7px] flex flex-wrap items-center gap-[8px]">
                <span className="inline-flex items-center gap-[5px] rounded-full bg-[#EAF0FB] px-[10px] py-[3.5px] text-[10.5px] font-bold text-[#0B3A5B]">
                  <span className="h-[5.5px] w-[5.5px] rounded-full bg-[#0B3A5B]" />
                  {statusLabel(claim.status)}
                </span>

                {canSyncReviewStatus && (
                  <button
                    type="button"
                    onClick={markInReview}
                    className="rounded-full border border-[#DCE8F9] bg-[#F4F7FD] px-[10px] py-[3.5px] text-[10.5px] font-bold text-[#154B6B] hover:bg-[#DCE8F9] cursor-pointer"
                  >
                    {reviewStatusButtonLabel}
                  </button>
                )}
              </div>

              <div className="mt-[8px] flex flex-wrap items-center gap-x-[10px] gap-y-1 text-[11px] text-[#5B6B7B]">
                <span className="inline-flex items-center gap-[4px]">
                  <UserRound className="h-[12px] w-[12px]" />
                  Pasien:{" "}
                  <strong className="font-bold text-[#0B3A5B]">
                    {stringValue(patient.full_name, "Aulia Ramadhani")}
                  </strong>
                </span>
                <span>&bull;</span>
                <span className="inline-flex items-center gap-[4px]">
                  <Building2 className="h-[12px] w-[12px]" />
                  RS:{" "}
                  <strong className="font-semibold text-[#0B3A5B]">
                    {claim.hospital_name}
                  </strong>
                </span>
              </div>

              <div className="mt-[4px] flex flex-wrap items-center gap-[7px] text-[11px] text-[#5B6B7B]">
                <CreditCard className="h-[12px] w-[12px]" />
                <span>
                  Polis:{" "}
                  <strong className="font-bold text-[#0B3A5B]">
                    {stringValue(
                      policy.card_or_policy_number,
                      "GOLD-EXEC-889104"
                    )}
                  </strong>{" "}
                  ({stringValue(policy.plan_name, "Gold Executive Inpatient")})
                </span>
                <span className="rounded-full bg-[#D6F2E4] px-[8px] py-[2px] text-[9.5px] font-bold uppercase text-[#12805F]">
                  POLIS AKTIF
                </span>
              </div>
            </div>
          </div>

          {/* 2 Kotak Nominal di Kanan */}
          <div className="grid shrink-0 grid-cols-2 gap-[10px]">
            <div className="rounded-[10px] bg-[#EAF0FB]/80 px-[14px] py-[11px] text-center">
              <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                PENGAJUAN RS SWASTA
              </div>
              <div className="mt-[4px] text-[18px] font-extrabold tabular-nums text-[#0B3A5B]">
                {rupiah(requestedAmount)}
              </div>
              <div className="mt-[2px] text-[10px] text-[#5B6B7B]">
                Total Bill RS: {rupiah(totalHospitalBill)}
              </div>
            </div>

            <div className="rounded-[10px] bg-[#EAF0FB]/80 px-[14px] py-[11px] text-center">
              <div className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                REKOMENDASI MANFAAT
              </div>
              <div className="mt-[4px] text-[18px] font-extrabold tabular-nums text-[#0B3A5B]">
                {rupiah(recommendedApproved)}
              </div>
              <div className="mt-[2px] text-[10px] font-bold text-[#D0214F]">
                Ekses Tambahan: {rupiah(numericDeduction)}
              </div>
            </div>
          </div>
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

      {/* Grid 2 Kolom */}
      <div className="grid grid-cols-1 items-start gap-[14px] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* KOLOM KIRI */}
        <div className="min-w-0 space-y-[14px]">
          {/* Verifikasi Batas Manfaat Polis */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-[9px]">
                <Wallet
                  className="mt-[2px] h-[16px] w-[16px] text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <div>
                  <h2 className="text-[15px] font-bold text-[#0B3A5B]">
                    Verifikasi Batas Manfaat Polis
                  </h2>
                  <p className="mt-[2px] text-[11px] text-[#5B6B7B]">
                    Katalog pertanggungan paket:{" "}
                    {stringValue(
                      policy.plan_name,
                      "Gold Executive Inpatient & Surgical Plan"
                    )}
                  </p>
                </div>
              </div>

              <span className="rounded-[7px] bg-[#EAF0FB] px-[10px] py-[4px] text-[10px] font-bold leading-[1.25] text-[#0B3A5B]">
                Deductible 0% (Jaringan Rekanan Utama)
              </span>
            </header>

            <div className="mt-[14px] grid grid-cols-1 gap-[10px] sm:grid-cols-3">
              <div className="rounded-[10px] bg-[#F4F7FD] p-[13px]">
                <div className="text-[10.5px] font-semibold text-[#5B6B7B]">
                  Plafon Tahunan RI
                </div>
                <div className="mt-[6px] text-[16px] font-extrabold tabular-nums text-[#0B3A5B]">
                  {rupiah(Number(policy.annual_limit) || 200_000_000)}
                </div>
                <div className="mt-[3px] text-[10.5px] font-bold text-[#0B3A5B]">
                  Sisa:{" "}
                  {rupiah(
                    Number(policy.remaining_limit) || 200_000_000
                  )}
                </div>
                <div className="mt-[8px] h-[5px] w-full overflow-hidden rounded-full bg-[#DCE8F9]">
                  <div
                    className="h-full rounded-full bg-[#154B6B]"
                    style={{ width: "22%" }}
                  />
                </div>
              </div>

              <div className="rounded-[10px] bg-[#F4F7FD] p-[13px]">
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-[#5B6B7B]">
                  <span>Manfaat Kamar (RI)</span>
                  <Bed className="h-[13px] w-[13px]" />
                </div>
                <div className="mt-[6px] text-[16px] font-extrabold tabular-nums text-[#0B3A5B]">
                  {rupiah(Number(policy.room_daily_limit) || 3_500_000)}{" "}
                  <span className="text-[10px] font-medium text-[#5B6B7B]">
                    / hari
                  </span>
                </div>
                <div className="mt-[3px] text-[10px] text-[#5B6B7B]">
                  Paviliun VVIP (5 Hari)
                </div>
                <div className="mt-[6px] flex items-center gap-1 text-[10px] font-bold text-[#12805F]">
                  <CheckCircle2 className="h-[11.5px] w-[11.5px]" />
                  <span>Sesuai limit kamar</span>
                </div>
              </div>

              <div className="rounded-[10px] bg-[#F4F7FD] p-[13px]">
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-[#5B6B7B]">
                  <span>Bedah Jantung &amp; Kateter</span>
                  <HeartPulse className="h-[13px] w-[13px]" />
                </div>
                <div className="mt-[6px] text-[15.5px] font-extrabold tabular-nums text-[#0B3A5B]">
                  Maks. Rp 85.000.000
                </div>
                <div className="mt-[3px] text-[10px] text-[#5B6B7B]">
                  Sesuai tagihan / per kasus
                </div>
                <div className="mt-[6px] text-[10px] font-bold text-[#154B6B]">
                  Termasuk Stent Balon
                </div>
              </div>
            </div>
          </section>

          {/* Koordinasi Biaya Kasus (CoB Multi-Payer Breakdown) */}
          <section className="overflow-hidden rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-[9px]">
                <Network
                  className="mt-[2px] h-[16px] w-[16px] text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <div>
                  <h2 className="text-[15px] font-bold leading-[1.25] text-[#0B3A5B]">
                    Koordinasi Biaya Kasus (CoB Multi-Payer Breakdown)
                  </h2>
                  <p className="mt-[2px] text-[11px] text-[#5B6B7B]">
                    Penjamin Primer: BPJS JKN &bull; Penjamin Sekunder:{" "}
                    {entityName}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-[5px] rounded-[7px] bg-[#EAF0FB] px-[10px] py-[5px] text-[10.5px] font-bold text-[#0B3A5B]">
                <ReceiptText className="h-[12px] w-[12px]" />
                Lembar Tagihan Kasir
              </span>
            </header>

            {/* Stacked Bar */}
            <div className="mt-[14px]">
              <div className="flex h-[22px] w-full overflow-hidden rounded-[7px] bg-[#EAF0FB] text-[10px] font-bold text-white">
                <div
                  className="flex items-center justify-center bg-[#335E7E]"
                  style={{ width: `${bpjsPct}%` }}
                >
                  {bpjsPct}%
                </div>
                <div
                  className="flex items-center justify-center bg-[#0B3A5B]"
                  style={{ width: `${insurerPct}%` }}
                >
                  {insurerPct}% {entityName.replace("PT Asuransi ", "")}
                </div>
                <div
                  className="flex items-center justify-center bg-[#B91C4F]"
                  style={{ width: `${patientPct}%` }}
                >
                  {patientPct}%
                </div>
              </div>

              <div className="mt-[8px] flex flex-wrap gap-x-[14px] gap-y-1 text-[10.5px] font-semibold text-[#0B3A5B]">
                <span className="inline-flex items-center gap-[5px]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#335E7E]" />
                  BPJS JKN (Primer): {rupiah(primaryAmount)}
                </span>
                <span className="inline-flex items-center gap-[5px]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#0B3A5B]" />
                  Diajukan ke Asuransi: {rupiah(requestedAmount)}
                </span>
                <span className="inline-flex items-center gap-[5px]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#B91C4F]" />
                  Selisih Non-Kover Awal: {rupiah(initialPatientExcess)}
                </span>
              </div>
            </div>

            {/* Tabel Itemized */}
            <div className="mt-[14px] overflow-x-auto rounded-[10px] border border-[#E3EAF5]">
              <table className="w-full min-w-[580px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E3EAF5] bg-[#F4F7FD] text-[9.5px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                    <th className="px-3 py-2.5">KATEGORI TAGIHAN</th>
                    <th className="px-3 py-2.5 text-right">BILLING RS</th>
                    <th className="px-3 py-2.5 text-right">
                      KOVER BPJS (PRIMER)
                    </th>
                    <th className="px-3 py-2.5 text-right text-[#0B3A5B]">
                      TAGIHAN ASURANSI
                    </th>
                    <th className="px-3 py-2.5 text-right text-[#D0214F]">
                      EKSES PASIEN AWAL
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F6] text-[11.5px]">
                  {billRows.map((row, idx) => (
                    <tr key={`${row.category}-${idx}`} className="bg-white">
                      <td className="px-3 py-3 font-semibold text-[#0B3A5B]">
                        {row.category}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-[#0B3A5B]">
                        {rupiah(row.subtotal)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-[#5B6B7B]">
                        {rupiah(row.bpjs_portion)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-extrabold tabular-nums text-[#0B3A5B]">
                        {rupiah(row.insurer_portion)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-[#D0214F]">
                        {rupiah(row.patient_portion)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[#D3E0F2] bg-[#EAF0FB] text-[12px] font-extrabold">
                    <td className="px-3 py-3 text-[#0B3A5B]">
                      Total Akumulasi Biaya
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-[#0B3A5B]">
                      {rupiah(totalHospitalBill)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-[#0B3A5B]">
                      {rupiah(primaryAmount)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-[#0B3A5B]">
                      {rupiah(requestedAmount)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-[#D0214F]">
                      {rupiah(initialPatientExcess)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Checklist Dokumen Berkas Klaim */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-[9px]">
                <Folder
                  className="mt-[2px] h-[16px] w-[16px] text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <div>
                  <h2 className="text-[15px] font-bold text-[#0B3A5B]">
                    Checklist Dokumen Berkas Klaim
                  </h2>
                  <p className="mt-[2px] text-[11px] text-[#5B6B7B]">
                    {rawDocs.length > 0
                      ? `${rawDocs.length} dokumen terlampir pada paket subklaim`
                      : "5 dokumen audit kepatuhan adjudikasi asuransi swasta"}
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#FCE4EA] px-[10px] py-[3.5px] text-[10px] font-bold text-[#D0214F]">
                &bull; Pemeriksaan Berkas
              </span>
            </header>

            <div className="mt-[14px] space-y-[8px]">
              {(rawDocs.length > 0
                ? rawDocs.map((doc, idx) => ({
                    title: stringValue(
                      doc.doc_type ?? doc.file_name ?? doc.name,
                      `Dokumen ${idx + 1}`
                    ),
                    sub: stringValue(
                      doc.file_name,
                      "Berkas digital pendukung klaim"
                    ),
                    valid:
                      stringValue(
                        doc.validation_status ?? doc.status,
                        "VALID"
                      ).toUpperCase() === "VALID",
                  }))
                : DEFAULT_DOCS
              ).map((doc) => (
                <div
                  key={doc.title}
                  className={`flex items-center justify-between gap-3 rounded-[10px] px-[13px] py-[11px] ${
                    doc.valid ? "bg-[#F4F7FD]" : "bg-[#FFF5F7]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-[10px]">
                    <span
                      className={`flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full ${
                        doc.valid
                          ? "bg-[#DCE8F9] text-[#154B6B]"
                          : "bg-[#FCE4EA] text-[#D0214F]"
                      }`}
                    >
                      {doc.valid ? (
                        <CheckCircle2 className="h-[15px] w-[15px]" />
                      ) : (
                        <AlertCircle className="h-[15px] w-[15px]" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <strong className="block truncate text-[12px] font-bold text-[#0B3A5B]">
                        {doc.title}
                      </strong>
                      <span
                        className={`block truncate text-[10.5px] ${
                          doc.valid ? "text-[#5B6B7B]" : "text-[#D0214F]"
                        }`}
                      >
                        {doc.sub}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-[8px]">
                    <span
                      className={`rounded-full px-[10px] py-[3.5px] text-[10px] font-bold ${
                        doc.valid
                          ? "bg-[#EAF0FB] text-[#154B6B]"
                          : "bg-[#D0214F] text-white"
                      }`}
                    >
                      {doc.valid ? "Valid" : "Butuh Klarifikasi Medis"}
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
          {/* Kalkulasi Adjudikasi Klaim */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <header className="flex items-start justify-between gap-2 border-b border-[#EEF2F6] pb-[12px]">
              <div className="flex items-start gap-[9px]">
                <Calculator
                  className="mt-[2px] h-[17px] w-[17px] text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <div>
                  <h2 className="text-[15px] font-bold text-[#0B3A5B]">
                    Kalkulasi Adjudikasi Klaim
                  </h2>
                  <p className="mt-[2px] text-[10.5px] text-[#5B6B7B]">
                    Simulasi persetujuan penjaminan asuransi swasta
                  </p>
                </div>
              </div>

              <span className="rounded-[6px] bg-[#EAF0FB] px-[8px] py-[3px] text-[10px] font-bold text-[#0B3A5B]">
                Mode API
              </span>
            </header>

            <form onSubmit={calculatePreview} className="mt-[14px] space-y-[10px]">
              <div className="flex items-center justify-between rounded-[9px] bg-[#F4F7FD] px-[12px] py-[10px] text-[11.5px]">
                <span className="font-medium text-[#5B6B7B]">
                  Nilai Diajukan RS (Subklaim)
                </span>
                <strong className="text-[14px] font-extrabold tabular-nums text-[#0B3A5B]">
                  {rupiah(requestedAmount)}
                </strong>
              </div>

              <div className="rounded-[9px] bg-[#FFF7F9] p-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="deduction-input"
                    className="flex items-center gap-1.5 text-[11px] font-bold text-[#D0214F]"
                  >
                    <MinusCircle className="h-[13px] w-[13px]" />
                    <span>Potongan Item Non-Cover Polis</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-[12px] font-bold text-[#D0214F]">
                      &minus;Rp
                    </span>
                    <input
                      id="deduction-input"
                      type="text"
                      inputMode="numeric"
                      value={formatNumberID(numericDeduction)}
                      onChange={(e) => {
                        setDeduction(e.target.value.replace(/\D/g, ""));
                        setPreview(null);
                      }}
                      className="h-[28px] w-[112px] rounded-[6px] border border-[#F3CCD8] bg-white px-[8px] text-right text-[13px] font-extrabold tabular-nums text-[#D0214F] outline-none focus:border-[#D0214F]"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setPreview(null);
                  }}
                  placeholder="Alasan potongan (wajib jika potongan > Rp 0, min. 8 karakter)…"
                  className="mt-[8px] h-[30px] w-full rounded-[6px] border border-[#E3EAF5] bg-white px-[9px] text-[10.5px] italic text-[#5B6B7B] outline-none focus:border-[#154B6B]"
                />

                <button
                  type="submit"
                  disabled={previewLoading}
                  className="mt-[8px] flex h-[30px] w-full items-center justify-center gap-[5px] rounded-[7px] border border-[#DCE8F9] bg-white text-[10.5px] font-bold text-[#154B6B] transition-colors hover:bg-[#EAF0FB] disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-[12px] w-[12px]" />
                  <span>
                    {previewLoading
                      ? "Menghitung Preview..."
                      : "Hitung Preview Adjudikasi"}
                  </span>
                </button>
              </div>
            </form>

            {/* Rekomendasi Nilai Disetujui */}
            <div className="mt-[10px] rounded-[10px] bg-[#EAF0FB]/80 p-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#154B6B]">
                  REKOMENDASI NILAI DISETUJUI
                </span>
                <span className="rounded-[5px] bg-[#DCE8F9] px-[7px] py-[2px] text-[9.5px] font-bold text-[#0B3A5B]">
                  {coveragePct}% Total Billing RS
                </span>
              </div>
              <div className="mt-[6px] flex flex-wrap items-baseline justify-between gap-2">
                <strong className="text-[20px] font-extrabold tabular-nums text-[#0B3A5B]">
                  {rupiah(recommendedApproved)}
                </strong>
                <span className="text-[10px] font-medium text-[#5B6B7B]">
                  Status: Siap Ditransfer ke RS
                </span>
              </div>
            </div>

            {/* Dampak Ekses Tambahan Pasien */}
            <div className="mt-[10px] rounded-[10px] border border-[#F6D5DF] bg-[#FFF5F7] p-[11px]">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-[#D0214F]">
                <AlertCircle className="h-[13px] w-[13px]" />
                <span>Dampak Ekses Tambahan Pasien</span>
              </div>
              <p className="mt-[4px] text-[10.5px] leading-[1.45] text-[#3E5366]">
                Nilai pemotongan{" "}
                <strong className="font-bold text-[#0B3A5B]">
                  {rupiah(numericDeduction)}
                </strong>{" "}
                akan dialihkan menjadi beban ekses pasien di kasir RS, sehingga
                total ekses akhir pasien menjadi{" "}
                <strong className="font-bold text-[#0B3A5B]">
                  {rupiah(finalPatientExcess)}
                </strong>{" "}
                (dari semula {rupiah(initialPatientExcess)}).
              </p>
            </div>

            {/* Catatan Memo Reviewer */}
            <div className="mt-[12px]">
              <div className="mb-[6px] flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-bold text-[#0B3A5B]">
                  Catatan Memo Reviewer &amp; Tim Billing RS
                </span>
                <span className="text-[9.5px] text-[#5B6B7B]">
                  Tercatat di Surat Keputusan
                </span>
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Catatan untuk rumah sakit atau dasar adjudikasi…"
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
                  {saving
                    ? "Mengirim Keputusan..."
                    : `Setujui Klaim (${rupiah(recommendedApproved)})`}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-[8px]">
                <button
                  type="button"
                  disabled={saving || isDecided}
                  onClick={() => void submitDecision("REVISION_REQUIRED")}
                  className="flex h-[34px] items-center justify-center gap-[5px] rounded-[8px] bg-[#EAF0FB] px-3 text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <MessageSquare className="h-[12.5px] w-[12.5px]" />
                  <span>Minta Klarifikasi</span>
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

            <div className="mt-[12px] flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F6] pt-[10px] text-[10px] text-[#5B6B7B]">
              <span>
                Otoritas Underwriter:{" "}
                <strong className="text-[#0B3A5B]">
                  Level 2 (s.d Rp 100 Juta)
                </strong>
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#154B6B]">
                <LockKeyhole className="h-[11px] w-[11px]" />
                Tersertifikasi AAK
              </span>
            </div>
          </section>

          {/* Riwayat Tahapan Kasus */}
          <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
            <h3 className="text-[14px] font-bold text-[#0B3A5B]">
              Riwayat Tahapan Kasus
            </h3>

            <div className="mt-[12px] space-y-[11px]">
              {(claim.logs && claim.logs.length > 0
                ? claim.logs.map((log, idx) => ({
                    title: (log.action || "Aktivitas Klaim").replaceAll("_", " "),
                    sub: `${dateTime(log.created_at)} • ${log.notes || log.actor_name || "Sistem"}`,
                    highlight: idx === 0,
                  }))
                : [
                    {
                      title: "Penjaminan Awal BPJS Selesai",
                      sub: `Kover ${rupiah(primaryAmount)}`,
                      highlight: false,
                    },
                    {
                      title: "Berkas Subklaim Diterima Asuransi",
                      sub: claim.hospital_name,
                      highlight: false,
                    },
                    {
                      title: "Proses Adjudikasi Manfaat Polis",
                      sub: "Bambang Sudarsono (Underwriter)",
                      highlight: true,
                    },
                  ]
              ).map((step, idx) => (
                <div key={`${step.title}-${idx}`} className="flex items-start gap-[9px]">
                  <span
                    className={`mt-[2px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full ${
                      step.highlight
                        ? "bg-[#FCE4EA] text-[#D0214F]"
                        : "bg-[#0B3A5B] text-white"
                    }`}
                  >
                    {step.highlight ? (
                      <FileCheck2 className="h-[10px] w-[10px]" />
                    ) : (
                      <ClipboardCheck className="h-[10px] w-[10px]" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-bold leading-[1.25] text-[#0B3A5B]">
                      {step.title}
                    </div>
                    <div
                      className={`mt-[2px] text-[10.5px] ${
                        step.highlight
                          ? "font-semibold text-[#D0214F]"
                          : "text-[#5B6B7B]"
                      }`}
                    >
                      {step.sub}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
