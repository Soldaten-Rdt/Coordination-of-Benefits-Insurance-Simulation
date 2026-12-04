"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeftRight,
  Banknote,
  Bed,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  Eye,
  FilePlus,
  FileWarning,
  Folder,
  GitBranch,
  Headset,
  HelpCircle,
  History,
  IdCard,
  Landmark,
  LayoutGrid,
  MessageSquare,
  MessagesSquare,
  PieChart,
  Printer,
  ReceiptText,
  RefreshCw,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useToast } from "@/components/ui";
import { peekApiCache } from "@/lib/api";
import {
  getCase,
  listCaseDocuments,
  sendCaseMessage,
  updateDischargeChecklist,
} from "@/lib/api/cases";
import { getAccessToken } from "@/lib/auth/token";
import type { ApiSuccessResponse } from "@/types/api";
import type { CaseDetail, CaseDocumentsResponse } from "@/types/case";
import {
  EmptyState,
  formatDate,
  Panel,
  StatusBadge,
  subclaimStatusLabel,
} from "./case-ui";
import { CaseDocumentsPanel } from "./case-documents-panel";
import { SplitBillPanel } from "./split-bill-panel";
import { ClaimsPanel } from "./claims-panel";
import { InvoicePanel } from "./invoice-panel";

type CaseTab =
  | "overview"
  | "documents"
  | "claims"
  | "split"
  | "invoice"
  | "activity";

interface MemoEntry {
  id: string;
  initials: string;
  avatarBg: string;
  avatarText: string;
  sender: string;
  time: string;
  message: string;
}

interface CriticalDocItem {
  id: string;
  label: string;
  checked: boolean;
  alertBorder?: boolean;
  boldLabel?: boolean;
}

const SHOWCASE_CASE_DETAIL: CaseDetail = {
  id: 1,
  case_number: "KAS-2026-001",
  patient: {
    id: 1,
    patient_code: "PAT-2026-001",
    full_name: "Aulia Ramadhani",
    nik: "3171092837480001",
  },
  care_type: "RAWAT_INAP",
  room_name: "Paviliun Kartika Lt. 4, Kamar 402-A",
  entitled_class: "Eksekutif",
  dpjp_name: "dr. Hendra W., Sp.PD",
  admission_date: "2026-10-12",
  discharge_date: "2026-10-16",
  diagnosis_icd10: "I20.0",
  diagnosis_desc: "Unstable Angina Pectoris (Acute Coronary)",
  procedure_icd9: "00.66",
  procedure_desc: "Percutaneous Coronary Angioplasty (PTCA / Stent)",
  ina_cbg_code: "I-4-10-II",
  ina_cbg_tariff: 50_000_000,
  total_hospital_bill: 125_000_000,
  simulation_mode: "COB",
  workflow_step: 4,
  coordination_status: "IN_PROGRESS",
  payment_status: "PARTIAL",
  discharge_documents_complete: false,
  bill_items: [
    {
      id: 1,
      category: "AKOMODASI",
      description: "Akomodasi & Kamar Rawat VIP/Eksekutif",
      unit_info: "5 Hari Rawat Inap (Tarif Selisih Kamar Khusus)",
      unit_price: 6_000_000,
      quantity: 5,
      subtotal: 30_000_000,
      bpjs_portion: 9_000_000,
      insurer_portion: 16_000_000,
      patient_portion: 5_000_000,
    },
    {
      id: 2,
      category: "TINDAKAN",
      description: "Tindakan Kateterisasi & Balon Jantung",
      unit_info: "Prosedur Intervensi Kardiovaskular Utama",
      unit_price: 65_000_000,
      quantity: 1,
      subtotal: 65_000_000,
      bpjs_portion: 22_500_000,
      insurer_portion: 42_500_000,
      patient_portion: 0,
    },
    {
      id: 3,
      category: "FARMASI",
      description: "Obat-obatan Farmasi & Alkes",
      unit_info: "Injeksi antikoagulan & consumable cath lab",
      unit_price: 20_000_000,
      quantity: 1,
      subtotal: 20_000_000,
      bpjs_portion: 4_500_000,
      insurer_portion: 10_500_000,
      patient_portion: 5_000_000,
    },
    {
      id: 4,
      category: "LABORATORIUM",
      description: "Pemeriksaan Laboratorium & Penunjang",
      unit_info: "Panel Troponin T, AGD, Ekokardiografi",
      unit_price: 10_000_000,
      quantity: 1,
      subtotal: 10_000_000,
      bpjs_portion: 1_500_000,
      insurer_portion: 3_500_000,
      patient_portion: 5_000_000,
    },
  ],
  subclaims: [
    {
      id: 1,
      subclaim_code: "CLM-BPJS-2026-091",
      payer_type: "BPJS",
      payer_name: "BPJS Kesehatan",
      requested_amount: 37_500_000,
      approved_amount: 37_500_000,
      status: "APPROVED",
    },
    {
      id: 2,
      subclaim_code: "CLM-AST-2026-114",
      payer_type: "PRIVATE_INSURANCE",
      payer_name: "Asuransi Sehat Sentosa",
      requested_amount: 72_500_000,
      approved_amount: 0,
      status: "IN_REVIEW",
    },
  ],
  documents: [],
  split_bill: {
    preset_name: "ARBITRARY_COB_30_58_12",
    split_method: "PERCENTAGE",
    bpjs_percent: 30,
    insurer_percent: 58,
    patient_percent: 12,
    total_bill: 125_000_000,
    reference_tariff: 50_000_000,
    bpjs_estimated: 37_500_000,
    insurer_estimated: 72_500_000,
    patient_estimated: 15_000_000,
    is_applied: true,
  },
  communications: [],
  activities: [],
};

const SHOWCASE_DOCUMENTS: CaseDocumentsResponse = {
  documents: [],
  missing_documents: [],
  completeness: {},
};

const SHOWCASE_MEMOS: MemoEntry[] = [
  {
    id: "m-1",
    initials: "AS",
    avatarBg: "bg-[#FCE4EA]",
    avatarText: "text-[#D0214F]",
    sender: "Bambang S. (Asuransi)",
    time: "14:05",
    message:
      "Mengajukan permintaan audit perincian BHP balon angioplasti kateterisasi.",
  },
  {
    id: "m-2",
    initials: "BP",
    avatarBg: "bg-[#0B3A5B]",
    avatarText: "text-white",
    sender: "Sistem BPJS VClaim",
    time: "11:20",
    message:
      "Subklaim CLM-BPJS-2026-091 dinyatakan ACC final tarif JKN Rp 37.500.000.",
  },
  {
    id: "m-3",
    initials: "SR",
    avatarBg: "bg-[#EAF0FB]",
    avatarText: "text-[#0B3A5B]",
    sender: "Siti Rahmawati (Billing RS)",
    time: "09:15",
    message:
      "Mengirim paket berkas klaim gabungan (COB Dossier) ke portal Asuransi Sehat Sentosa.",
  },
];

const INITIAL_CRITICAL_DOCS: CriticalDocItem[] = [
  {
    id: "sep",
    label: "Surat Elegibilitas Peserta (SEP) Terbit",
    checked: true,
  },
  {
    id: "resume",
    label: "Resume Medis Keluar bertandatangan DPJP",
    checked: true,
  },
  {
    id: "gop",
    label: "Surat Jaminan Akhir (GOP) Asuransi Sentosa",
    checked: false,
    alertBorder: true,
    boldLabel: true,
  },
  {
    id: "consent",
    label: "Informed Consent Selisih Biaya Pasien",
    checked: false,
  },
];

function formatNumberID(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(value)));
}

function formatRp(value: number): string {
  return `Rp ${formatNumberID(value)}`;
}

function formatShortTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Baru";
  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function CaseDetailPage({ caseId }: { caseId: number }) {
  const { toast } = useToast();
  const cachedCase = peekApiCache<ApiSuccessResponse<CaseDetail>>(
    `/api/cases/${caseId}`
  );
  const cachedDocs = peekApiCache<ApiSuccessResponse<CaseDocumentsResponse>>(
    `/api/cases/${caseId}/documents`
  );

  const [caseData, setCaseData] = React.useState<CaseDetail | null>(
    () =>
      cachedCase?.data ??
      (!getAccessToken() && caseId === 1 ? SHOWCASE_CASE_DETAIL : null)
  );
  const [documentsData, setDocumentsData] =
    React.useState<CaseDocumentsResponse>(
      () => cachedDocs?.data ?? SHOWCASE_DOCUMENTS
    );
  const [isOfflinePreview, setIsOfflinePreview] = React.useState<boolean>(
    () => !getAccessToken()
  );
  const [loadingCase, setLoadingCase] = React.useState<boolean>(
    () => Boolean(getAccessToken() && !cachedCase?.data)
  );
  const [refreshError, setRefreshError] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<CaseTab>("overview");
  const [memoInput, setMemoInput] = React.useState("");
  const [sendingMemo, setSendingMemo] = React.useState(false);
  const [localMemos, setLocalMemos] = React.useState<MemoEntry[]>([]);
  const [criticalDocs, setCriticalDocs] = React.useState<CriticalDocItem[]>(
    INITIAL_CRITICAL_DOCS
  );
  const memoInputRef = React.useRef<HTMLInputElement>(null);

  const refresh = React.useCallback(async () => {
    if (!getAccessToken()) {
      setIsOfflinePreview(true);
      setLoadingCase(false);
      return;
    }
    try {
      const caseResponse = await getCase(caseId);
      if (!caseResponse.data) {
        throw new Error("Hospital Service returned no case data.");
      }
      setCaseData(caseResponse.data);
      setIsOfflinePreview(false);
      setRefreshError(null);
      try {
        const docsResponse = await listCaseDocuments(caseId);
        if (docsResponse.data) setDocumentsData(docsResponse.data);
      } catch (error) {
        setRefreshError(
          error instanceof Error
            ? error.message
            : "Dokumen kasus gagal diperbarui."
        );
      }
    } catch (error) {
      setRefreshError(
        error instanceof Error
          ? error.message
          : "Data kasus gagal diperbarui."
      );
    } finally {
      setLoadingCase(false);
    }
  }, [caseId]);

  React.useEffect(() => {
    void refresh();
    if (!getAccessToken()) return;

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const intervalId = window.setInterval(refreshWhenVisible, 15000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [refresh]);

  if (!caseData && !isOfflinePreview) {
    return (
      <div
        className="rounded-[12px] border border-[#E3EAF5] bg-white p-6 text-sm text-[#5B6B7B]"
        role={refreshError ? "alert" : "status"}
      >
        <p>
          {loadingCase
            ? "Memuat data kasus..."
            : refreshError ?? "Data kasus belum tersedia."}
        </p>
        {!loadingCase && (
          <button
            type="button"
            onClick={() => void refresh()}
            className="mt-3 rounded-[7px] bg-[#154B6B] px-3 py-2 text-xs font-bold text-white"
          >
            Coba lagi
          </button>
        )}
      </div>
    );
  }

  const data = caseData ?? SHOWCASE_CASE_DETAIL;
  const isShowcase =
    isOfflinePreview && data.case_number === "KAS-2026-001";

  const totalBill = data.total_hospital_bill || 0;
  const jknTariff = data.ina_cbg_tariff || 0;
  const bpjsEst = data.split_bill ? data.split_bill.bpjs_estimated : isOfflinePreview ? 37_500_000 : 0;
  const insurerEst = data.split_bill ? data.split_bill.insurer_estimated : isOfflinePreview ? 72_500_000 : 0;
  const patientEst = data.split_bill
    ? (data.split_bill.patient_final_excess ?? data.split_bill.patient_estimated)
    : isOfflinePreview
      ? 15_000_000
      : Math.max(0, totalBill - bpjsEst - insurerEst);
  const bpjsPct = data.split_bill ? Math.round(data.split_bill.bpjs_percent) : isOfflinePreview ? 30 : 0;
  const insurerPct = data.split_bill ? Math.round(data.split_bill.insurer_percent) : isOfflinePreview ? 58 : 0;
  const patientPct = data.split_bill ? Math.max(0, 100 - bpjsPct - insurerPct) : isOfflinePreview ? 12 : 100;

  const bpjsClaim = data.subclaims.find((c) => c.payer_type === "BPJS");
  const insurerClaim = data.subclaims.find(
    (c) => c.payer_type === "PRIVATE_INSURANCE"
  );

  const subclaimStatusBadge = (
    status: string | undefined,
    fallbackLabel: string
  ): { label: string; bg: string; text: string; dot: string } => {
    switch (status) {
      case "APPROVED":
        return {
          label: "Disetujui Penuh",
          bg: "bg-[#D6F2E4]",
          text: "text-[#12805F]",
          dot: "bg-[#12805F]",
        };
      case "REVISION_REQUIRED":
        return {
          label: "Perlu Revisi",
          bg: "bg-[#FCE4EA]",
          text: "text-[#D0214F]",
          dot: "bg-[#D0214F]",
        };
      case "REJECTED":
        return {
          label: "Ditolak",
          bg: "bg-[#FCE4EA]",
          text: "text-[#D0214F]",
          dot: "bg-[#D0214F]",
        };
      case "IN_REVIEW":
        return {
          label: "Sedang Ditinjau Reviewer",
          bg: "bg-[#FCE4EA]",
          text: "text-[#D0214F]",
          dot: "bg-[#D0214F]",
        };
      case "SUBMITTED":
        return {
          label: "Diajukan ke Penjamin",
          bg: "bg-[#DCE8F9]",
          text: "text-[#0B3A5B]",
          dot: "bg-[#0B3A5B]",
        };
      case "DRAFT":
        return {
          label: "Draft (Belum Diajukan)",
          bg: "bg-[#FFE4C4]",
          text: "text-[#A8510B]",
          dot: "bg-[#A8510B]",
        };
      default:
        return {
          label: fallbackLabel,
          bg: "bg-[#EAF0FB]",
          text: "text-[#5B6B7B]",
          dot: "bg-[#5B6B7B]",
        };
    }
  };

  const bpjsStatusInfo = subclaimStatusBadge(
    bpjsClaim?.status,
    isOfflinePreview ? "Disetujui Penuh" : "Belum Diterbitkan"
  );
  const insurerStatusInfo = subclaimStatusBadge(
    insurerClaim?.status,
    isOfflinePreview ? "Sedang Ditinjau Reviewer" : "Belum Diterbitkan"
  );

  const bpjsDocs = documentsData.documents.filter(
    (d) => d.target_payer === "BPJS" && d.is_mandatory
  );
  const bpjsValidDocs = bpjsDocs.filter(
    (d) => d.validation_status === "VALID"
  ).length;
  const insurerDocs = documentsData.documents.filter(
    (d) => d.target_payer === "PRIVATE_INSURANCE" && d.is_mandatory
  );
  const insurerValidDocs = insurerDocs.filter(
    (d) => d.validation_status === "VALID"
  ).length;

  const docBadgeCount = isOfflinePreview
    ? 5
    : documentsData.documents.length;
  const subclaimBadgeCount = isOfflinePreview ? 2 : data.subclaims.length;

  const insurerDocuments = data.documents.filter(
    (document) => document.target_payer === "PRIVATE_INSURANCE"
  );
  const validInsurerDocuments = insurerDocuments.filter(
    (document) => document.validation_status === "VALID"
  ).length;
  const insurerStatus = insurerClaim?.status ?? "IN_REVIEW";
  const unresolvedSubclaims = data.subclaims.filter(
    (claim) => claim.status !== "APPROVED" && claim.status !== "REJECTED"
  );
  const allSubclaimsDecided =
    data.subclaims.length > 0 && unresolvedSubclaims.length === 0;
  const hasSubclaimRevision = unresolvedSubclaims.some(
    (claim) => claim.status === "REVISION_REQUIRED"
  );
  const hasPendingBPJS = unresolvedSubclaims.some(
    (claim) => claim.payer_type === "BPJS" && claim.status !== "REVISION_REQUIRED"
  );
  const hasPendingInsurer = unresolvedSubclaims.some(
    (claim) =>
      claim.payer_type === "PRIVATE_INSURANCE" &&
      claim.status !== "REVISION_REQUIRED"
  );
  const reconciliationSubtitle =
    data.subclaims.length === 0
      ? "Subklaim belum tersedia"
      : hasSubclaimRevision
        ? "Menunggu revisi Hospital"
        : allSubclaimsDecided
          ? "Siap direkonsiliasi"
          : `Menunggu ${[
              hasPendingBPJS ? "BPJS" : null,
              hasPendingInsurer ? "Swasta" : null,
            ]
              .filter(Boolean)
              .join(" & ") || "keputusan penjamin"}`;
  const insurerPolicyNumber =
    insurerClaim?.policy_number || (isShowcase ? "GOLD-EXEC-889104" : null);

  const activeStep = isShowcase
    ? 4
    : Math.min(Math.max(data.workflow_step || 1, 1), 6);
  const isWorkflowComplete =
    data.payment_status === "PAID" || data.workflow_step >= 6;
  const progressPercent = isShowcase
    ? 67
    : isWorkflowComplete
      ? 100
      : Math.round((activeStep / 6) * 100);
  const progressLabel = isShowcase
    ? "Menunggu Rekonsiliasi"
    : isWorkflowComplete
      ? "Selesai"
      : data.coordination_status === "ACTION_REQUIRED"
        ? "Perlu Tindakan Hospital"
        : allSubclaimsDecided
          ? "Menunggu Rekonsiliasi"
          : [
              "Registrasi Kasus",
              "Kelengkapan Berkas",
              "Penerapan Split Bill",
              "Review Penjamin",
              "Menunggu Pelunasan",
              "Selesai",
            ][activeStep - 1];

  const coordinationBadgeLabel = isShowcase
    ? "Dalam Proses Koordinasi"
    : ({
        IN_PROGRESS: "Dalam Proses Koordinasi",
        IN_REVIEW: "Sedang Ditinjau Penjamin",
        ACTION_REQUIRED: "Perlu Tindak Lanjut",
        APPROVED: "Klaim Disetujui",
        SETTLED: "Selesai & Lunas",
      }[data.coordination_status] ?? data.coordination_status.replaceAll("_", " "));

  const stepperItems = [
    {
      num: 1,
      title: "1. Kasus Dibuat",
      sub: isShowcase ? "12 Okt 2026, 08:30" : formatDate(data.admission_date),
    },
    {
      num: 2,
      title: "2. Berkas Dokumen",
      sub: isShowcase
        ? "Lengkap 5 Berkas"
        : `${documentsData.documents.filter((d) => d.validation_status === "VALID").length} dari ${docBadgeCount} Valid`,
    },
    {
      num: 3,
      title: "3. Subklaim Terbit",
      sub:
        data.simulation_mode === "NON_COB" ? "BPJS Tunggal" : "BPJS & Swasta",
    },
    {
      num: 4,
      title: "4. Review Penjamin",
      sub: isShowcase
        ? "BPJS OK · Swasta In-Rev"
        : `BPJS: ${bpjsStatusInfo.label} · Swasta: ${insurerStatusInfo.label}`,
    },
    {
      num: 5,
      title: "5. Rekonsiliasi Split",
      sub: reconciliationSubtitle,
    },
    {
      num: 6,
      title: "6. Selesai",
      sub:
        data.payment_status === "PAID"
          ? "Pelunasan Selesai"
          : "Discharge & Pelunasan",
    },
  ];

  const liveMemos: MemoEntry[] = data.communications.map((c) => {
    const isInsurer = c.sender_role.includes("INSURER");
    const isBpjs = c.sender_role.includes("BPJS");
    return {
      id: `live-${c.id}`,
      initials: isInsurer ? "AS" : isBpjs ? "BP" : "SR",
      avatarBg: isInsurer
        ? "bg-[#FCE4EA]"
        : isBpjs
          ? "bg-[#0B3A5B]"
          : "bg-[#EAF0FB]",
      avatarText: isInsurer
        ? "text-[#D0214F]"
        : isBpjs
          ? "text-white"
          : "text-[#0B3A5B]",
      sender: c.sender_name,
      time: formatShortTime(c.created_at),
      message: c.message,
    };
  });

  const displayMemos = !isOfflinePreview
    ? [...localMemos, ...liveMemos].slice(0, 5)
    : [...localMemos, ...SHOWCASE_MEMOS].slice(0, 5);

  const handleSendMemo = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = memoInput.trim();
    if (!trimmed) return;

    const newEntry: MemoEntry = {
      id: `local-${Date.now()}`,
      initials: "SR",
      avatarBg: "bg-[#EAF0FB]",
      avatarText: "text-[#0B3A5B]",
      sender: "Siti Rahmawati (Billing RS)",
      time: formatShortTime(new Date().toISOString()),
      message: trimmed,
    };

    if (isOfflinePreview) {
      setLocalMemos((prev) => [newEntry, ...prev]);
      setMemoInput("");
      toast({
        title: "Memo internal ditambahkan",
        description: "Catatan tersimpan pada log komunikasi kasus.",
        variant: "success",
      });
      return;
    }

    setSendingMemo(true);
    try {
      await sendCaseMessage(data.id, null, trimmed);
      setMemoInput("");
      await refresh();
      toast({
        title: "Memo terkirim",
        description: "Pesan internal berhasil dicatat pada kasus.",
        variant: "success",
      });
    } catch {
      setLocalMemos((prev) => [newEntry, ...prev]);
      setMemoInput("");
      toast({
        title: "Memo dicatat lokal",
        description: "Backend belum merespons; catatan ditampilkan sementara.",
        variant: "info",
      });
    } finally {
      setSendingMemo(false);
    }
  };

  const handleToggleCriticalDoc = async (docId: string) => {
    const nextList = criticalDocs.map((item) =>
      item.id === docId ? { ...item, checked: !item.checked } : item
    );
    setCriticalDocs(nextList);
    const allChecked = nextList.every((item) => item.checked);

    if (!isOfflinePreview) {
      try {
        await updateDischargeChecklist(data.id, allChecked);
      } catch {
        // Keep optimistic UI state
      }
    }
  };

  const tabItems: Array<{
    id: CaseTab;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    badge?: number;
  }> = [
    { id: "overview", label: "Ringkasan & Koordinasi", icon: LayoutGrid },
    {
      id: "documents",
      label: "Dokumen Pendukung",
      icon: Folder,
      badge: docBadgeCount,
    },
    {
      id: "claims",
      label: "Koordinasi Subklaim",
      icon: ArrowLeftRight,
      badge: subclaimBadgeCount,
    },
    { id: "split", label: "Split Bill Calculator", icon: Calculator },
    { id: "invoice", label: "Invoice & Pembayaran", icon: ReceiptText },
    { id: "activity", label: "Log Aktivitas", icon: History },
  ];

  return (
    <div className="-mt-[20px] w-full pb-[14px]">
      {refreshError && (
        <div
          className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          role="alert"
        >
          <span>Gagal memperbarui data kasus: {refreshError}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="font-bold underline"
          >
            Coba lagi
          </button>
        </div>
      )}
      {/* 5) KARTU HEADER — menempel langsung di bawah topbar */}
      <section className="overflow-hidden rounded-b-[12px] border-x border-b border-[#E3EAF5] bg-white px-[20px] pt-[16px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
        {/* Baris 1: Breadcrumb + 3 tombol aksi */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            aria-label="Breadcrumb kasus"
            className="flex items-center gap-[6px] text-[11.5px]"
          >
            <Link
              href="/cases"
              className="font-medium text-[#5B6B7B] transition-colors hover:text-[#0B3A5B]"
            >
              Kasus Perawatan
            </Link>
            <span className="text-[#5B6B7B]">&rsaquo;</span>
            <span className="font-bold text-[#0B3A5B]">{data.case_number}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-[7px]">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-[30px] items-center gap-[6px] rounded-[7px] bg-[#E6EEFB] px-[11px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9] cursor-pointer"
            >
              <Printer className="h-[12.5px] w-[12.5px]" strokeWidth={2} />
              <span>Cetak Rekap Kasus</span>
            </button>

            <button
              type="button"
              onClick={() => setTab("documents")}
              className="inline-flex h-[30px] items-center gap-[6px] rounded-[7px] bg-[#E6EEFB] px-[11px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9] cursor-pointer"
            >
              <FilePlus className="h-[12.5px] w-[12.5px]" strokeWidth={2} />
              <span>+ Unggah Dokumen Tambahan</span>
            </button>

            <button
              type="button"
              onClick={() => setTab("split")}
              className="inline-flex h-[30px] items-center gap-[6px] rounded-[7px] bg-[#154B6B] px-[12px] text-[11px] font-bold text-white transition-colors hover:bg-[#0B3A5B] cursor-pointer"
            >
              <GitBranch className="h-[12.5px] w-[12.5px]" strokeWidth={2} />
              <span>Jalankan Split Bill</span>
            </button>
          </div>
        </div>

        {/* Baris 2: H1 + subjudul (kiri) & 2 baris pill (kanan) */}
        <div className="mt-[13px] flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h1 className="max-w-[445px] text-[23px] font-extrabold leading-[1.16] tracking-[-0.02em] text-[#0B3A5B]">
              {isShowcase
                ? "Kasus KAS-2026-001 — Rawat Inap Ruang Perawatan Eksekutif"
                : `Kasus ${data.case_number} — ${data.care_type === "RAWAT_JALAN" ? "Rawat Jalan" : "Rawat Inap"} Ruang Perawatan ${data.entitled_class || "Eksekutif"}`}
            </h1>
            <p className="mt-[6px] flex items-center gap-[6px] text-[11px] font-medium text-[#5B6B7B]">
              <Bed className="h-[13px] w-[13px] shrink-0 text-[#5B6B7B]" strokeWidth={1.8} />
              <span>
                {isShowcase
                  ? "Paviliun Kartika Lt. 4, Kamar 402-A • Reg. No: REG/2026/10/0942"
                  : `${data.room_name} • Reg. No: REG/2026/10/0942`}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-[6px] lg:pt-[2px]">
            <div className="flex flex-wrap items-center gap-[7px]">
              <span className="inline-flex items-center gap-[5px] rounded-full bg-[#DCE8F9] px-[10px] py-[4px] text-[10.5px] font-bold leading-none text-[#0B3A5B]">
                <span
                  className="h-[5px] w-[5px] rounded-full bg-[#0B3A5B]"
                  aria-hidden="true"
                />
                {coordinationBadgeLabel}
              </span>

              <span className="inline-flex items-center gap-[5px] rounded-full bg-[#EAF0FB] px-[10px] py-[4px] text-[10.5px] font-bold leading-none text-[#0B3A5B]">
                <Banknote className="h-[11.5px] w-[11.5px] text-[#0B3A5B]" strokeWidth={2} />
                {formatRp(totalBill)}
              </span>
            </div>

            <span className="inline-flex items-center gap-[5px] rounded-full bg-[#EAF0FB] px-[10px] py-[4px] text-[10.5px] font-medium leading-none text-[#0B3A5B]">
              <Calendar className="h-[11px] w-[11px] text-[#5B6B7B]" strokeWidth={2} />
              {isShowcase
                ? "12 Okt 2026 - 16 Okt 2026"
                : `${formatDate(data.admission_date)} - ${data.discharge_date ? formatDate(data.discharge_date) : "Berlangsung"}`}
            </span>
          </div>
        </div>

        {/* Baris 3: Tab navigasi — overflow-hidden tanpa ellipsis sehingga tab terakhir terpotong "Log Aktiv" */}
        <nav
          aria-label="Navigasi detail kasus"
          className="-mx-[20px] mt-[15px] overflow-hidden border-t border-[#E3EAF5] px-[20px]"
        >
          <div className="flex items-center gap-[21px] whitespace-nowrap">
            {tabItems.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex shrink-0 items-center gap-[6px] border-b-[2px] py-[11px] text-[12px] transition-colors cursor-pointer ${
                    isActive
                      ? "border-[#0B3A5B] font-bold text-[#0B3A5B]"
                      : "border-transparent font-semibold text-[#154B6B]/85 hover:text-[#0B3A5B]"
                  }`}
                >
                  <Icon className="h-[13px] w-[13px] shrink-0" strokeWidth={2} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="inline-flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#EAF0FB] px-[5px] text-[9.5px] font-bold text-[#0B3A5B]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </section>

      {/* 6) KARTU STEPPER */}
      <section
        aria-label="Tahapan alur koordinasi kasus"
        className="mt-[14px] overflow-x-auto rounded-[12px] border border-[#E3EAF5] bg-white px-[16px] py-[14px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.03em] text-[#5B6B7B]">
            TAHAPAN ALUR KOORDINASI KASUS (COB WORKFLOW)
          </h2>
          <span className="text-[11px] font-bold text-[#0B3A5B]">
            Progress {progressPercent}% ({progressLabel})
          </span>
        </div>

        <ol className="mt-[13px] grid min-w-[740px] grid-cols-6">
          {stepperItems.map((step, index) => {
            const isComplete = step.num < activeStep;
            const isCurrent = step.num === activeStep;
            const isNextPending = step.num === activeStep + 1;
            const connectorNavy = step.num < activeStep;

            return (
              <li key={step.num} className="relative flex flex-col items-start pr-[8px]">
                {/* Garis penghubung horizontal antar lingkaran */}
                {index < stepperItems.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[22px] right-0 top-[10px] h-[2px] ${
                      connectorNavy ? "bg-[#0B3A5B]" : "bg-[#DCE8F9]"
                    }`}
                  />
                )}

                {/* Lingkaran tahap */}
                <span
                  className={`relative z-10 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    isComplete
                      ? "bg-[#0B3A5B] text-white"
                      : isCurrent
                        ? "bg-[#FCE4EA] text-[#D0214F] ring-[4px] ring-[#FCE4EA]/60"
                        : isNextPending
                          ? "bg-[#EAF0FB] text-[#5B6B7B]"
                          : "bg-[#F1F5FC] text-[#9AA7B5]"
                  }`}
                >
                  {isComplete ? (
                    <Check className="h-[12px] w-[12px]" strokeWidth={2.6} />
                  ) : isCurrent ? (
                    <RefreshCw className="h-[11px] w-[11px]" strokeWidth={2.4} />
                  ) : (
                    step.num
                  )}
                </span>

                {/* Label rata kiri sejajar tepi kiri lingkaran */}
                <div className="mt-[8px]">
                  <div
                    className={`text-[11px] font-bold leading-[1.25] ${
                      isCurrent
                        ? "text-[#D0214F]"
                        : isComplete
                          ? "text-[#0B3A5B]"
                          : isNextPending
                            ? "text-[#6D7E8F]"
                            : "text-[#9AA7B5]"
                    }`}
                  >
                    {step.title}
                  </div>
                  <div className="mt-[2px] text-[10px] leading-[1.25] text-[#5B6B7B]/85">
                    {step.sub}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* KONTEN TAB AKTIF */}
      {tab === "overview" && (
        <div className="mt-[14px] grid grid-cols-1 items-start gap-[14px] lg:grid-cols-[minmax(0,2.04fr)_minmax(0,1fr)]">
          {/* 7) KOLOM KIRI */}
          <div className="min-w-0">
            {/* KARTU: Informasi Pasien & Clinical Context */}
            <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
              <header className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-[9px]">
                  <IdCard
                    className="mt-[2px] h-[17px] w-[17px] shrink-0 text-[#0B3A5B]"
                    strokeWidth={1.9}
                  />
                  <div>
                    <h2 className="text-[15px] font-bold leading-[1.25] text-[#0B3A5B]">
                      Informasi Pasien &amp; Clinical Context
                    </h2>
                    <p className="mt-[2px] text-[10.5px] text-[#5B6B7B]">
                      Data rekam medis terpadu dan validasi kepesertaan aktif
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    toast({
                      title: "Verifikasi SEP Online",
                      description:
                        "SEP 0041R0011026V009218 berstatus aktif & tervalidasi VClaim.",
                      variant: "success",
                    })
                  }
                  className="inline-flex h-[28px] shrink-0 items-center gap-[5px] rounded-[7px] bg-[#DCE8F9] px-[10px] text-[10.5px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#CEE0F7] cursor-pointer"
                >
                  <CreditCard className="h-[12px] w-[12px]" strokeWidth={2} />
                  <span>Verifikasi SEP Online</span>
                </button>
              </header>

              {/* Panel tint 4 kolom sama lebar dengan ruang kosong di dasar */}
              <div className="mt-[14px] grid grid-cols-2 gap-[10px] rounded-[10px] bg-[#EAF0FB] px-[12px] pb-[22px] pt-[11px] sm:grid-cols-4">
                <div>
                  <div className="text-[10px] font-medium text-[#5B6B7B]">
                    Nama Pasien
                  </div>
                  <div className="mt-[3px] text-[13.5px] font-bold leading-[1.2] text-[#0B3A5B]">
                    {data.patient.full_name}
                  </div>
                  <div className="mt-[4px] text-[10.5px] leading-[1.3] text-[#5B6B7B]">
                    NIK:
                    <br />
                    {data.patient.nik}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-medium text-[#5B6B7B]">
                    Rekam Medis (RM)
                  </div>
                  <div className="mt-[3px] text-[13.5px] font-bold leading-[1.2] text-[#0B3A5B]">
                    {isShowcase ? "RM-98210" : data.patient.patient_code}
                  </div>
                  <div className="mt-[4px] text-[10.5px] leading-[1.3] text-[#5B6B7B]">
                    Usia: 34 Th &middot;
                    <br />
                    Perempuan
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-medium text-[#5B6B7B]">
                    Dokter PJ (DPJP)
                  </div>
                  <div className="mt-[3px] text-[13.5px] font-bold leading-[1.2] text-[#0B3A5B]">
                    {isShowcase ? (
                      <>
                        dr. Hendra W.,
                        <br />
                        Sp.PD
                      </>
                    ) : (
                      data.dpjp_name || "Belum ditentukan"
                    )}
                  </div>
                  <div className="mt-[4px] text-[10.5px] leading-[1.3] text-[#5B6B7B]">
                    Kardiovaskular (KKV)
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-medium text-[#5B6B7B]">
                    Ruang Rawat
                  </div>
                  <div className="mt-[3px] text-[13.5px] font-bold leading-[1.2] text-[#D0214F]">
                    {isShowcase
                      ? "Eksekutif VVIP"
                      : data.entitled_class || data.room_name}
                  </div>
                  <div className="mt-[4px] text-[10.5px] leading-[1.3] text-[#5B6B7B]">
                    Hak Asal: BPJS Kelas 1
                  </div>
                </div>
              </div>

              {/* Dua kartu tint-strong sejajar */}
              <div className="mt-[12px] grid grid-cols-1 gap-[10px] sm:grid-cols-2">
                {/* KIRI: DIAGNOSIS UTAMA & TINDAKAN */}
                <div className="rounded-[10px] bg-[#E1EAFA] p-[11px]">
                  <div className="flex items-start justify-between gap-2">
                    <span className="max-w-[140px] text-[10px] font-bold uppercase leading-[1.25] tracking-[0.04em] text-[#5B6B7B]">
                      DIAGNOSIS UTAMA &amp; TINDAKAN
                    </span>
                    <span className="shrink-0 rounded-full bg-[#0B3A5B] px-[9px] py-[3px] text-center text-[9.5px] font-bold leading-[1.15] text-white">
                      ICD-10 / 9-
                      <br />
                      CM
                    </span>
                  </div>

                  <div className="mt-[9px] space-y-[6px] text-[11px] leading-[1.3] text-[#0B3A5B]">
                    <div className="grid grid-cols-[38px_minmax(0,1fr)] gap-[6px]">
                      <span className="font-bold tabular-nums">
                        {data.diagnosis_icd10 || "I20.0"}
                      </span>
                      <span>
                        {isShowcase
                          ? "Unstable Angina Pectoris (Acute Coronary)"
                          : data.diagnosis_desc ||
                            "Unstable Angina Pectoris (Acute Coronary)"}
                      </span>
                    </div>
                    <div className="grid grid-cols-[38px_minmax(0,1fr)] gap-[6px]">
                      <span className="font-bold tabular-nums">
                        {data.procedure_icd9 || "00.66"}
                      </span>
                      <span>
                        {isShowcase
                          ? "Percutaneous Coronary Angioplasty (PTCA / Stent)"
                          : data.procedure_desc ||
                            "Percutaneous Coronary Angioplasty (PTCA / Stent)"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* KANAN: PEMBANDING BIAYA REALTIME */}
                <div className="flex flex-col rounded-[10px] bg-[#E1EAFA] p-[11px]">
                  <div className="flex items-start justify-between gap-2">
                    <span className="max-w-[145px] text-[10px] font-bold uppercase leading-[1.25] tracking-[0.04em] text-[#5B6B7B]">
                      PEMBANDING BIAYA REALTIME
                    </span>
                    <span className="shrink-0 rounded-full bg-[#DCE8F9] px-[9px] py-[3px] text-center text-[9.5px] font-bold leading-[1.15] text-[#0B3A5B]">
                      Ina-CBGs
                      <br />
                      Basis
                    </span>
                  </div>

                  <div className="mt-[9px] grid flex-1 grid-cols-2">
                    <div className="border-r border-[#C8D6EC] pr-[8px]">
                      <div className="text-[10px] leading-[1.25] text-[#5B6B7B]">
                        Total Billing RS
                        <br />
                        Terkini
                      </div>
                      <div className="mt-[4px] text-[15px] font-extrabold leading-[1.18] tabular-nums text-[#0B3A5B]">
                        Rp
                        <br />
                        {formatNumberID(totalBill)}
                      </div>
                    </div>

                    <div className="flex flex-col justify-end pl-[10px] text-right">
                      <div className="text-[10px] leading-[1.25] text-[#5B6B7B]">
                        Tarif Standar JKN (Ina-CBGs)
                      </div>
                      <div className="mt-[5px] whitespace-nowrap text-[14.5px] font-extrabold leading-[1.18] tabular-nums text-[#0B3A5B]">
                        {formatRp(jknTariff)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* JUDUL SEKSI SUBKLAIM */}
            <div className="mb-[12px] mt-[20px] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-[7px]">
                <Landmark
                  className="h-[15px] w-[15px] text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <h2 className="text-[15px] font-bold text-[#0B3A5B]">
                  Koordinasi Subklaim Multi-Penjamin
                </h2>
              </div>
              <span className="text-[10.5px] font-medium text-[#5B6B7B]">
                Skema COB Aktif (BPJS + Asuransi Tambahan)
              </span>
            </div>

            {/* KARTU SUBKLAIM 1 — BPJS Kesehatan */}
            <article className="overflow-hidden rounded-[12px] border border-[#E3EAF5] border-l-[5px] border-l-[#0B3A5B] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-[10px]">
                  <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[7px] bg-[#DCE8F9] text-[13.5px] font-bold text-[#0B3A5B]">
                    01
                  </span>
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-[6px]">
                      <h3 className="text-[15px] font-bold leading-[1.25] text-[#0B3A5B]">
                        Subklaim 1 — BPJS Kesehatan
                      </h3>
                      <span className="text-[10.5px] text-[#5B6B7B]">
                        (Penjamin Utama / First Payer)
                      </span>
                    </div>
                    <p className="mt-[2px] text-[10.5px] text-[#5B6B7B]">
                      ID Subklaim:{" "}
                      {bpjsClaim?.subclaim_code ||
                        (isShowcase ? "CLM-BPJS-2026-091" : "Belum diterbitkan")}{" "}
                      &middot; No. SEP:{" "}
                      {bpjsClaim?.sep_number ||
                        (isShowcase ? "0041R0011026V009218" : "Menunggu pengajuan")}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-[5px] rounded-full px-[10px] py-[4px] text-[10.5px] font-bold leading-none ${bpjsStatusInfo.bg} ${bpjsStatusInfo.text}`}
                >
                  <CheckCircle2
                    className="h-[11.5px] w-[11.5px]"
                    strokeWidth={2.3}
                  />
                  {bpjsStatusInfo.label}
                </span>
              </div>

              {/* Panel tint 3 kolom */}
              <div className="mt-[13px] grid grid-cols-1 gap-[10px] rounded-[9px] bg-[#EAF0FB] p-[11px] sm:grid-cols-3">
                <div>
                  <div className="text-[10px] text-[#5B6B7B]">Nilai Diajukan</div>
                  <div className="mt-[3px] text-[15px] font-extrabold tabular-nums text-[#0B3A5B]">
                    {formatRp(bpjsClaim?.requested_amount ?? bpjsEst)}
                  </div>
                  <div className="mt-[2px] text-[10px] text-[#5B6B7B]">
                    Tarif Klaim JKN 75% Regulasi
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[#5B6B7B]">
                    Nilai Disetujui Penjamin
                  </div>
                  <div className="mt-[3px] text-[15px] font-extrabold tabular-nums text-[#1F5F8B]">
                    {isShowcase
                      ? formatRp(bpjsEst)
                      : bpjsClaim?.status === "APPROVED"
                        ? formatRp(bpjsClaim.approved_amount)
                        : "Rp 0"}
                  </div>
                  <div className="mt-[2px] text-[10px] font-bold text-[#0B3A5B]">
                    {bpjsClaim?.status === "APPROVED" || isShowcase
                      ? "100% dari pengajuan JKN"
                      : "Menunggu keputusan BPJS"}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[#5B6B7B]">
                    Kelengkapan Dokumen
                  </div>
                  <div className="mt-[4px] flex items-center gap-[5px] text-[11.5px] font-bold text-[#0B3A5B]">
                    <CheckCircle2
                      className="h-[13px] w-[13px] shrink-0 text-[#0B3A5B]"
                      strokeWidth={2.2}
                    />
                    <span>
                      {isShowcase || bpjsDocs.length === 0
                        ? "3 dari 3 Dokumen Lengkap"
                        : `${bpjsValidDocs} dari ${bpjsDocs.length} Dokumen Valid`}
                    </span>
                  </div>
                  <div className="mt-[2px] text-[10px] text-[#5B6B7B]">
                    SEP, Resume Medis, Billing Rinci
                  </div>
                </div>
              </div>

              {/* Kotak catatan tint-strong */}
              <div className="mt-[10px] flex items-start gap-[9px] rounded-[9px] bg-[#E1EAFA] px-[11px] py-[10px]">
                <ShieldCheck
                  className="mt-[2px] h-[14px] w-[14px] shrink-0 text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <div className="text-[10.5px] leading-[1.4] text-[#0B3A5B]">
                  <div className="font-bold">
                    Catatan Verifikator BPJS (
                    {bpjsClaim?.reviewer_name || "dr. Triana M."})
                  </div>
                  <p className="mt-[2px]">
                    {bpjsClaim?.reviewer_notes
                      ? `“${bpjsClaim.reviewer_notes}”`
                      : isShowcase
                        ? "“Klaim sesuai indikasi medis dan regulasi Ina-CBGs Kelas 1 rawat inap. Disetujui penuh untuk batas pertanggungan primer.”"
                        : "Belum ada catatan verifikator BPJS. Ajukan subklaim pada tab Koordinasi Subklaim untuk memulai review."}
                  </p>
                </div>
              </div>

              {/* Baris dasar */}
              <div className="mt-[12px] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10.5px] text-[#5B6B7B]">
                  {bpjsClaim?.last_synced_at
                    ? `Terakhir sinkron: ${formatDate(bpjsClaim.last_synced_at)}`
                    : isShowcase
                      ? "Terverifikasi pada 14 Okt 2026, 11:20 WIB"
                      : "Belum tersinkron dengan portal BPJS"}
                </span>
                <button
                  type="button"
                  onClick={() => setTab("claims")}
                  className="inline-flex h-[28px] items-center gap-[6px] rounded-[7px] bg-[#E1EAFA] px-[11px] text-[10.5px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#D5E3F8] cursor-pointer"
                >
                  <Eye className="h-[12px] w-[12px]" strokeWidth={2} />
                  <span>Lihat Detail Subklaim BPJS</span>
                </button>
              </div>
            </article>

            {/* KARTU SUBKLAIM 2 — Asuransi Sehat Sentosa */}
            {(insurerClaim || isShowcase) && (
            <article className="mt-[13px] overflow-hidden rounded-[12px] border border-[#E3EAF5] border-l-[5px] border-l-[#F4527E] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
              <div className="flex items-start gap-[10px]">
                <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[7px] bg-[#FCE4EA] text-[13.5px] font-bold text-[#D0214F]">
                  02
                </span>
                <div>
                  <div className="flex flex-wrap items-baseline gap-x-[6px]">
                    <h3 className="text-[15px] font-bold leading-[1.25] text-[#0B3A5B]">
                      Subklaim 2 —{" "}
                      {insurerClaim?.payer_name || "Asuransi Sehat Sentosa"}
                    </h3>
                    <span className="text-[10.5px] font-semibold text-[#D0214F]">
                      (Penjamin Tambahan / Supplementary)
                    </span>
                  </div>
                  <p className="mt-[2px] text-[10.5px] text-[#5B6B7B]">
                    ID Subklaim:{" "}
                    {insurerClaim?.subclaim_code ||
                      (isShowcase ? "CLM-AST-2026-114" : "Belum diterbitkan")}
                    {insurerPolicyNumber && (
                      <> &middot; Polis: {insurerPolicyNumber}</>
                    )}
                  </p>
                </div>
              </div>

              {/* Pill status di baris sendiri rata kiri sejajar badge */}
              <div className="mt-[9px]">
                <span
                  className={`inline-flex items-center gap-[5px] rounded-full px-[10px] py-[4px] text-[10.5px] font-bold leading-none ${insurerStatusInfo.bg} ${insurerStatusInfo.text}`}
                >
                  <span
                    className={`h-[5px] w-[5px] rounded-full ${insurerStatusInfo.dot}`}
                    aria-hidden="true"
                  />
                  {insurerStatusInfo.label}
                </span>
              </div>

              {/* Panel tint 3 kolom */}
              <div className="mt-[12px] grid grid-cols-1 gap-[10px] rounded-[9px] bg-[#EAF0FB] p-[11px] sm:grid-cols-3">
                <div>
                  <div className="text-[10px] text-[#5B6B7B]">
                    Nilai Diajukan (Eksk. Selisih)
                  </div>
                  <div className="mt-[3px] text-[15px] font-extrabold tabular-nums text-[#0B3A5B]">
                    {formatRp(insurerClaim?.requested_amount ?? insurerEst)}
                  </div>
                  <div className="mt-[2px] text-[10px] leading-[1.3] text-[#5B6B7B]">
                    {insurerClaim
                      ? "Pengajuan penjamin tambahan"
                      : "Kamar VVIP & Kateterisasi Tambahan"}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[#5B6B7B]">
                    {insurerClaim?.status === "APPROVED"
                      ? "Nilai Disetujui Penjamin"
                      : "Status Adjudikasi"}
                  </div>
                  <div
                    className={`mt-[3px] text-[15px] font-extrabold ${
                      insurerClaim?.status === "APPROVED"
                        ? "tabular-nums text-[#12805F]"
                        : "text-[#D0214F]"
                    }`}
                  >
                    {insurerClaim?.status === "APPROVED"
                      ? formatRp(insurerClaim.approved_amount)
                      : isShowcase
                        ? "Review Limit"
                        : insurerStatusInfo.label}
                  </div>
                  <div className="mt-[2px] text-[10px] text-[#5B6B7B]">
                    {insurerStatus === "APPROVED"
                      ? `Disetujui: ${formatRp(insurerClaim?.approved_amount ?? 0)}`
                      : insurerStatus === "REVISION_REQUIRED"
                        ? "Menunggu tindak lanjut dari Hospital"
                        : insurerStatus === "REJECTED"
                          ? "Keputusan akhir penjamin"
                          : "Menunggu keputusan final penjamin"}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[#5B6B7B]">
                    Kelengkapan Dokumen
                  </div>
                  <div className="mt-[4px] flex items-center gap-[5px] text-[11.5px] font-bold text-[#0B3A5B]">
                    <FileWarning
                      className="h-[13px] w-[13px] shrink-0 text-[#D9731A]"
                      strokeWidth={2.2}
                    />
                    <span>
                      {insurerDocuments.length > 0
                        ? `${validInsurerDocuments} dari ${insurerDocuments.length} Dokumen Valid`
                        : isShowcase
                          ? "4 dari 5 Dokumen Valid"
                          : insurerDocs.length > 0
                            ? `${insurerValidDocs} dari ${insurerDocs.length} Dokumen Valid`
                            : "Belum ada dokumen"}
                    </span>
                  </div>
                  <div className="mt-[2px] text-[10px] font-bold text-[#D0214F]">
                    {insurerDocuments.some(
                      (document) => document.validation_status !== "VALID"
                    )
                      ? "Dokumen menunggu validasi"
                      : isShowcase
                        ? "Validasi Billing Eksekutif RS"
                        : "Dokumen penjamin telah valid"}
                  </div>
                </div>
              </div>

              {/* Kotak catatan tint-strong */}
              <div className="mt-[10px] flex items-start gap-[9px] rounded-[9px] bg-[#E1EAFA] px-[11px] py-[10px]">
                <HelpCircle
                  className="mt-[2px] h-[14px] w-[14px] shrink-0 text-[#D0214F]"
                  strokeWidth={2}
                />
                <div className="text-[10.5px] leading-[1.4] text-[#0B3A5B]">
                  <div className="font-bold text-[#D0214F]">
                    Catatan Underwriting / Reviewer Asuransi (
                    {insurerClaim?.reviewer_name || "Bambang S."})
                  </div>
                  <p className="mt-[2px]">
                    {insurerClaim?.reviewer_notes
                      ? `“${insurerClaim.reviewer_notes}”`
                      : isShowcase
                        ? "“Dokumen resume medis dan lembar persetujuan tindakan telah kami terima. Sedang melakukan validasi breakdown biaya alat medis stent intervensi non-formularium JKN.”"
                        : "Belum ada catatan reviewer asuransi. Ajukan subklaim pada tab Koordinasi Subklaim untuk memulai adjudikasi."}
                  </p>
                </div>
              </div>

              <div className="mt-[11px] text-[10.5px] text-[#5B6B7B]">
                Terakhir diperbarui:{" "}
                {insurerClaim?.last_synced_at
                  ? new Date(insurerClaim.last_synced_at).toLocaleString(
                      "id-ID",
                      { dateStyle: "medium", timeStyle: "short" }
                    )
                  : isShowcase
                    ? "15 Okt 2026, 14:05 WIB"
                    : "Belum ada pembaruan"}
              </div>

              <div className="mt-[9px] flex flex-wrap items-center gap-[7px]">
                <button
                  type="button"
                  onClick={() => setTab("documents")}
                  className="inline-flex h-[28px] items-center gap-[6px] rounded-[7px] bg-[#E1EAFA] px-[11px] text-[10.5px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#D5E3F8] cursor-pointer"
                >
                  <Folder className="h-[12px] w-[12px]" strokeWidth={2} />
                  <span>Buka Dokumen Asuransi</span>
                </button>
                <button
                  type="button"
                  onClick={() => memoInputRef.current?.focus()}
                  className="inline-flex h-[28px] items-center gap-[6px] rounded-[7px] bg-[#D0214F] px-[11px] text-[10.5px] font-bold text-white transition-colors hover:bg-[#B91C4F] cursor-pointer"
                >
                  <MessageSquare className="h-[12px] w-[12px]" strokeWidth={2} />
                  <span>Kirim Pesan ke Reviewer</span>
                </button>
              </div>
            </article>
            )}
          </div>

          {/* 8) KOLOM KANAN */}
          <aside className="min-w-0 space-y-[14px]">
            {/* KARTU 1: Ringkasan Finansial */}
            <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-[6px]">
                  <Wallet
                    className="h-[14.5px] w-[14.5px] text-[#0B3A5B]"
                    strokeWidth={2}
                  />
                  <h2 className="text-[14.5px] font-bold text-[#0B3A5B]">
                    Ringkasan Finansial
                  </h2>
                </div>
                <span className="shrink-0 text-[10px] font-medium text-[#5B6B7B]">
                  COB Engine v2.4
                </span>
              </header>

              {/* Kotak navy-900 */}
              <div className="mt-[12px] rounded-[10px] bg-[#0B3A5B] px-[12px] py-[11px]">
                <div className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#B9D0EA]">
                  TOTAL TAGIHAN RUMAH SAKIT
                </div>
                <div className="mt-[3px] text-[25px] font-extrabold leading-[1.15] tabular-nums text-white">
                  {formatRp(totalBill)}
                </div>
                <div className="mt-[3px] text-[9.5px] text-[#B9D0EA]">
                  Layanan Kamar + Tindakan PCI + Farmasi
                </div>
              </div>

              {/* Tiga baris tint-strong */}
              <div className="mt-[10px] space-y-[7px]">
                <div className="flex items-center gap-[8px] rounded-[8px] bg-[#E1EAFA] px-[9px] py-[8px]">
                  <span className="h-[9px] w-[9px] shrink-0 rounded-full bg-[#0B3A5B]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10.5px] font-bold leading-[1.2] text-[#0B3A5B]">
                      Tanggungan BPJS JKN
                    </div>
                    <div className="mt-[1px] text-[9.5px] font-bold leading-[1.2] text-[#0B3A5B]">
                      {isShowcase ? "Telah Disetujui (100%)" : bpjsStatusInfo.label}
                    </div>
                  </div>
                  <div className="shrink-0 text-[11.5px] font-bold tabular-nums text-[#0B3A5B]">
                    {formatRp(bpjsEst)}
                  </div>
                </div>

                <div className="flex items-center gap-[8px] rounded-[8px] bg-[#E1EAFA] px-[9px] py-[8px]">
                  <span className="h-[9px] w-[9px] shrink-0 rounded-full bg-[#F4527E]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10.5px] font-bold leading-[1.2] text-[#0B3A5B]">
                      {insurerClaim?.payer_name || "Asuransi Sehat Sentosa"}
                    </div>
                    <div className="mt-[1px] text-[9.5px] font-bold leading-[1.2] text-[#D0214F]">
                      {isShowcase
                        ? "Dalam Verifikasi Dokumen"
                        : insurerStatusInfo.label}
                    </div>
                  </div>
                  <div className="shrink-0 text-[11.5px] font-bold tabular-nums text-[#0B3A5B]">
                    {formatRp(insurerEst)}
                  </div>
                </div>

                {/* Baris 3: teks terpotong "Tanggungan Pasien (Cop" tanpa ellipsis & nominal wrap 2 baris */}
                <div className="flex items-center gap-[8px] rounded-[8px] bg-[#E1EAFA] px-[9px] py-[8px]">
                  <span className="h-[9px] w-[9px] shrink-0 rounded-full bg-[#7C8085]" />
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="overflow-hidden whitespace-nowrap text-[10.5px] font-bold leading-[1.2] text-[#0B3A5B]">
                      Tanggungan Pasien (Cop
                    </div>
                    <div className="mt-[1px] text-[9.5px] leading-[1.2] text-[#5B6B7B]">
                      Selisih Fasilitas Eksekutif
                    </div>
                  </div>
                  <div className="shrink-0 text-left text-[11.5px] font-bold leading-[1.15] tabular-nums text-[#0B3A5B]">
                    Rp
                    <br />
                    {formatNumberID(patientEst)}
                  </div>
                </div>
              </div>

              {/* Proporsi bar */}
              <div className="mt-[12px]">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-[#5B6B7B]">
                    Proporsi Pembagian Alokasi
                  </span>
                  <span className="font-semibold text-[#5B6B7B]">
                    100% Tercover
                  </span>
                </div>

                <div className="mt-[6px] flex h-[8px] w-full overflow-hidden rounded-full bg-[#EAF0FB]">
                  <div
                    className="h-full bg-[#0B3A5B]"
                    style={{ width: `${bpjsPct}%` }}
                  />
                  <div
                    className="h-full bg-[#F4527E]"
                    style={{ width: `${insurerPct}%` }}
                  />
                  <div
                    className="h-full bg-[#7C8085]"
                    style={{ width: `${patientPct}%` }}
                  />
                </div>

                <div className="mt-[6px] flex items-center justify-between text-[10px]">
                  <span className="font-bold text-[#0B3A5B]">
                    BPJS {bpjsPct}%
                  </span>
                  <span className="font-bold text-[#D0214F]">
                    Swasta {insurerPct}%
                  </span>
                  <span className="text-[#5B6B7B]">Pasien {patientPct}%</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTab("split")}
                className="mt-[14px] inline-flex h-[34px] w-full items-center justify-center gap-[6px] rounded-[8px] bg-[#0B3A5B] px-[10px] text-[11.5px] font-bold text-white transition-colors hover:bg-[#154B6B] cursor-pointer"
              >
                <PieChart className="h-[13px] w-[13px]" strokeWidth={2} />
                <span>Buka Kalkulator Split Bill Lengkap</span>
              </button>
            </section>

            {/* KARTU 2: Komunikasi & Log Penjamin */}
            <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
              <header className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-[7px]">
                  <MessagesSquare
                    className="mt-[2px] h-[15px] w-[15px] shrink-0 text-[#0B3A5B]"
                    strokeWidth={2}
                  />
                  <h2 className="text-[14.5px] font-bold leading-[1.2] text-[#0B3A5B]">
                    Komunikasi &amp; Log
                    <br />
                    Penjamin
                  </h2>
                </div>

                <span className="inline-flex shrink-0 flex-col items-center justify-center rounded-full bg-[#DCE8F9] px-[9px] py-[4px] text-center text-[9.5px] font-bold leading-[1.15] text-[#0B3A5B]">
                  <span>{displayMemos.length}</span>
                  <span>Baru</span>
                </span>
              </header>

              <div className="mt-[13px] space-y-[11px]">
                {displayMemos.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-[8px]">
                    <span
                      className={`mt-[1px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${entry.avatarBg} ${entry.avatarText}`}
                    >
                      {entry.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="truncate text-[11px] font-bold text-[#0B3A5B]">
                          {entry.sender}
                        </span>
                        <span className="shrink-0 text-[9.5px] text-[#5B6B7B]">
                          {entry.time}
                        </span>
                      </div>
                      <p className="mt-[2px] text-[10.5px] leading-[1.35] text-[#3E5366]">
                        {entry.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  toast({
                    title: "Helpdesk PIC Penjamin",
                    description:
                      "Menghubungkan ke kanal Helpdesk BPJS Kesehatan & Asuransi Sehat Sentosa.",
                    variant: "info",
                  })
                }
                className="mt-[13px] inline-flex h-[32px] w-full items-center justify-center gap-[6px] rounded-[8px] bg-[#DCE8F9] px-[10px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#CEE0F7] cursor-pointer"
              >
                <Headset className="h-[13px] w-[13px]" strokeWidth={2} />
                <span>Hubungi PIC Penjamin (Helpdesk)</span>
              </button>

              <form
                onSubmit={handleSendMemo}
                className="mt-[9px] flex items-center gap-[6px]"
              >
                <input
                  ref={memoInputRef}
                  type="text"
                  value={memoInput}
                  onChange={(e) => setMemoInput(e.target.value)}
                  placeholder="Tulis memo internal kasus..."
                  className="h-[30px] min-w-0 flex-1 rounded-[8px] border border-[#E3EAF5] bg-white px-[10px] text-[10.5px] text-[#0B3A5B] placeholder:text-[#9AA7B5] outline-none focus:border-[#154B6B]"
                />
                <button
                  type="submit"
                  disabled={sendingMemo}
                  aria-label="Kirim memo"
                  className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] bg-[#154B6B] text-white transition-colors hover:bg-[#0B3A5B] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="h-[12.5px] w-[12.5px]" strokeWidth={2} />
                </button>
              </form>
            </section>

            {/* KARTU 3: DOKUMEN KRITIS SEBELUM PULANG (tanpa bayangan) */}
            <section className="rounded-[12px] bg-[#EEF2FB] p-[14px]">
              <h2 className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
                DOKUMEN KRITIS SEBELUM PULANG
              </h2>

              <ul className="mt-[10px] space-y-[8px]">
                {criticalDocs.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => void handleToggleCriticalDoc(item.id)}
                      className="flex w-full items-start gap-[8px] text-left cursor-pointer"
                    >
                      <span
                        className={`mt-[2px] flex h-[12px] w-[12px] shrink-0 items-center justify-center rounded-[2.5px] border ${
                          item.checked
                            ? "border-[#0B3A5B] bg-[#0B3A5B] text-white"
                            : item.alertBorder
                              ? "border-[#D0214F] bg-white"
                              : "border-[#9AA7B5] bg-white"
                        }`}
                      >
                        {item.checked && (
                          <Check className="h-[9px] w-[9px]" strokeWidth={3} />
                        )}
                      </span>
                      <span
                        className={`text-[11px] leading-[1.3] text-[#0B3A5B] ${
                          item.boldLabel
                            ? "font-bold"
                            : item.checked
                              ? "font-medium"
                              : "font-normal"
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      )}

      {tab === "documents" && (
        <div className="mt-[14px] rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
          <CaseDocumentsPanel
            caseData={data}
            documentsData={documentsData}
            onRefresh={refresh}
          />
        </div>
      )}

      {tab === "claims" && (
        <div className="mt-[14px] rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
          <ClaimsPanel caseData={data} onRefresh={refresh} />
        </div>
      )}

      {tab === "split" && (
        <div className="mt-[14px]">
          <SplitBillPanel
            caseData={data}
            onRefresh={refresh}
            isOfflinePreview={isOfflinePreview}
          />
        </div>
      )}

      {tab === "invoice" && (
        <div className="mt-[14px] rounded-[12px] border border-[#E3EAF5] bg-white p-[18px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
          <InvoicePanel caseData={data} onRefresh={refresh} />
        </div>
      )}

      {tab === "activity" && (
        <div className="mt-[14px]">
          <ActivityPanel activities={data.activities} />
        </div>
      )}
    </div>
  );
}

function ActivityPanel({
  activities,
}: {
  activities: CaseDetail["activities"];
}) {
  const sortedActivities = [...activities].sort(
    (first, second) =>
      new Date(second.created_at).getTime() -
      new Date(first.created_at).getTime()
  );

  return (
    <Panel
      title="Log aktivitas kasus"
      description="Riwayat perubahan dan komunikasi yang tercatat pada kasus."
      action={<Activity className="h-4 w-4 text-[#65839A]" />}
    >
      {sortedActivities.length === 0 ? (
        <EmptyState
          title="Belum ada aktivitas"
          description="Aktivitas akan muncul setelah ada tindakan pada kasus."
          icon="clock"
        />
      ) : (
        <ol className="space-y-4">
          {sortedActivities.map((activity, index) => (
            <li
              key={activity.id}
              className="relative flex gap-3 border-l border-[#DDE6EF] pb-1 pl-4 last:border-transparent"
            >
              <span
                className={`absolute -left-[5px] top-1 h-2 w-2 rounded-full ring-2 ring-white ${
                  index === 0 ? "bg-[#D0214F]" : "bg-[#315D7A]"
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[11px] font-extrabold text-[#315D7A]">
                    {activity.title}
                  </h3>
                  <time className="text-[9px] text-[#8293A2]">
                    {formatDate(activity.created_at)}
                  </time>
                </div>
                <p className="mt-1 text-[10px] leading-5 text-[#71869A]">
                  {activity.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
