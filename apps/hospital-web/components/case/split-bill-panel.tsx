"use client";

import * as React from "react";
import {
  Calculator,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  FileCheck2,
  Hourglass,
  Info,
  ListFilter,
  PieChart,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
  Wallet,
  Zap,
} from "lucide-react";
import { useToast } from "@/components/ui";
import {
  applySplitBill,
  calculateSplitBill,
  getSplitBill,
} from "@/lib/api/cases";
import { ApiClientError } from "@/lib/api/client";
import type { CaseDetail, SplitBillInput, SplitBillResult } from "@/types/case";

export interface SplitBillPanelProps {
  caseData: CaseDetail;
  onRefresh: () => Promise<void>;
  isOfflinePreview?: boolean;
}

interface TableRowView {
  no: string;
  title: string;
  subtitle: string;
  total: number;
  bpjs: number;
  insurer: number;
  patient: number;
  badgeLines: [string] | [string, string];
  badgeTone: "tint" | "green" | "amber";
}

const SHOWCASE_ROWS: TableRowView[] = [
  {
    no: "01",
    title: "Akomodasi & Kamar Rawat VIP/Eksekutif",
    subtitle: "5 Hari Rawat Inap (Tarif Selisih Kamar Khusus)",
    total: 30_000_000,
    bpjs: 9_000_000,
    insurer: 16_000_000,
    patient: 5_000_000,
    badgeLines: ["Terdokumentasi"],
    badgeTone: "tint",
  },
  {
    no: "02",
    title: "Tindakan Kateterisasi & Balon Jantung",
    subtitle: "Prosedur Intervensi Kardiovaskular Utama",
    total: 65_000_000,
    bpjs: 22_500_000,
    insurer: 42_500_000,
    patient: 0,
    badgeLines: ["Clear Cover"],
    badgeTone: "green",
  },
  {
    no: "03",
    title: "Obat-obatan Farmasi & Alkes",
    subtitle: "Injeksi antikoagulan & consumable cath lab",
    total: 20_000_000,
    bpjs: 4_500_000,
    insurer: 10_500_000,
    patient: 5_000_000,
    badgeLines: ["Formularium", "Ekstra"],
    badgeTone: "amber",
  },
  {
    no: "04",
    title: "Pemeriksaan Laboratorium & Penunjang",
    subtitle: "Panel Troponin T, AGD, Ekokardiografi",
    total: 10_000_000,
    bpjs: 1_500_000,
    insurer: 3_500_000,
    patient: 5_000_000,
    badgeLines: ["Sesuai", "Permintaan"],
    badgeTone: "tint",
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

function formatJutaShort(value: number): string {
  if (value <= 0) return "Rp 0";
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    const formatted = Number.isInteger(jt)
      ? String(jt)
      : jt.toFixed(1).replace(/\.0$/, "");
    return `Rp ${formatted}jt`;
  }
  return formatRp(value);
}

function parseNumericInput(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

function distributePortions(
  items: CaseDetail["bill_items"],
  bpjsTarget: number,
  insurerTarget: number
): TableRowView[] {
  const sumSubtotals = items.reduce((acc, item) => acc + item.subtotal, 0);
  let bpjsRemaining = bpjsTarget;
  let insurerRemaining = insurerTarget;

  return items.map((item, idx) => {
    const isLast = idx === items.length - 1;
    const hasSavedPortions =
      (item.bpjs_portion ?? 0) > 0 ||
      (item.insurer_portion ?? 0) > 0 ||
      (item.patient_portion ?? 0) > 0;

    let bpjs = item.bpjs_portion ?? 0;
    let insurer = item.insurer_portion ?? 0;
    let patient = item.patient_portion ?? 0;

    if (!hasSavedPortions && sumSubtotals > 0) {
      if (isLast) {
        bpjs = Math.min(item.subtotal, Math.max(0, bpjsRemaining));
        insurer = Math.min(
          Math.max(0, item.subtotal - bpjs),
          Math.max(0, insurerRemaining)
        );
      } else {
        const ratio = item.subtotal / sumSubtotals;
        bpjs = Math.min(item.subtotal, Math.round(bpjsTarget * ratio));
        insurer = Math.min(
          Math.max(0, item.subtotal - bpjs),
          Math.round(insurerTarget * ratio)
        );
        bpjsRemaining -= bpjs;
        insurerRemaining -= insurer;
      }
      patient = Math.max(0, item.subtotal - bpjs - insurer);
    }

    const badgeInfo: Pick<TableRowView, "badgeLines" | "badgeTone"> =
      item.category === "TINDAKAN"
        ? { badgeLines: ["Clear Cover"], badgeTone: "green" }
        : item.category === "FARMASI"
          ? { badgeLines: ["Formularium", "Ekstra"], badgeTone: "amber" }
          : item.category === "LABORATORIUM"
            ? { badgeLines: ["Sesuai", "Permintaan"], badgeTone: "tint" }
            : { badgeLines: ["Terdokumentasi"], badgeTone: "tint" };

    return {
      no: String(idx + 1).padStart(2, "0"),
      title: item.description,
      subtitle: item.unit_info || item.category.replaceAll("_", " "),
      total: item.subtotal,
      bpjs,
      insurer,
      patient,
      ...badgeInfo,
    };
  });
}

export function SplitBillPanel({
  caseData,
  onRefresh,
  isOfflinePreview = false,
}: SplitBillPanelProps) {
  const { toast } = useToast();
  const isNonCob = caseData.simulation_mode === "NON_COB";
  const isShowcaseCase =
    caseData.case_number === "KAS-2026-001" && !isNonCob;

  const [method, setMethod] = React.useState<"PERCENTAGE" | "NOMINAL">(
    caseData.split_bill?.split_method ?? "PERCENTAGE"
  );
  const [preset, setPreset] = React.useState<string>(
    caseData.split_bill?.preset_name ??
      (isNonCob ? "BPJS_70_PATIENT_30" : "ARBITRARY_COB_30_58_12")
  );
  const [percent, setPercent] = React.useState({
    bpjs: caseData.split_bill?.bpjs_percent ?? (isNonCob ? 70 : 30),
    insurer: isNonCob ? 0 : (caseData.split_bill?.insurer_percent ?? 58),
    patient: caseData.split_bill?.patient_percent ?? (isNonCob ? 30 : 12),
  });
  const [billAmount, setBillAmount] = React.useState<number>(
    caseData.total_hospital_bill || 125_000_000
  );
  const [tariffAmount, setTariffAmount] = React.useState<number>(
    caseData.ina_cbg_tariff || 50_000_000
  );
  const [nominal, setNominal] = React.useState({
    bpjs: caseData.split_bill?.bpjs_estimated ?? 37_500_000,
    insurer: isNonCob ? 0 : (caseData.split_bill?.insurer_estimated ?? 72_500_000),
  });
  const [result, setResult] = React.useState<SplitBillResult | null>(
    caseData.split_bill ?? {
      preset_name: isNonCob ? "BPJS_70_PATIENT_30" : "ARBITRARY_COB_30_58_12",
      split_method: "PERCENTAGE",
      bpjs_percent: isNonCob ? 70 : 30,
      insurer_percent: isNonCob ? 0 : 58,
      patient_percent: isNonCob ? 30 : 12,
      total_bill: caseData.total_hospital_bill || 125_000_000,
      reference_tariff: caseData.ina_cbg_tariff || 50_000_000,
      bpjs_estimated: isNonCob
        ? Math.round((caseData.total_hospital_bill || 125_000_000) * 0.7)
        : 37_500_000,
      insurer_estimated: isNonCob ? 0 : 72_500_000,
      patient_estimated: isNonCob
        ? Math.round((caseData.total_hospital_bill || 125_000_000) * 0.3)
        : 15_000_000,
      is_applied: false,
    }
  );
  const [hasLocalEdits, setHasLocalEdits] = React.useState(false);
  const [calculating, setCalculating] = React.useState(false);
  const [applying, setApplying] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (isOfflinePreview) return;
    let active = true;
    getSplitBill(caseData.id)
      .then((response) => {
        if (!active || !response.data?.simulation) return;
        const sim = response.data.simulation;
        setResult(sim);
        setMethod(sim.split_method || "PERCENTAGE");
        setPreset(sim.preset_name || "ARBITRARY_COB_30_58_12");
        setPercent({
          bpjs: sim.bpjs_percent,
          insurer: isNonCob ? 0 : sim.insurer_percent,
          patient: sim.patient_percent,
        });
        setNominal({
          bpjs: sim.bpjs_estimated,
          insurer: isNonCob ? 0 : sim.insurer_estimated,
        });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ApiClientError && cause.status === 404) {
          return;
        }
      });
    return () => {
      active = false;
    };
  }, [caseData.id, isNonCob, isOfflinePreview]);

  const computeLocalSimulation = React.useCallback(
    (
      nextMethod: "PERCENTAGE" | "NOMINAL",
      nextPreset: string,
      nextPercent: { bpjs: number; insurer: number; patient: number },
      nextNominal: { bpjs: number; insurer: number },
      nextTotal: number,
      nextTariff: number
    ): SplitBillResult => {
      if (nextMethod === "NOMINAL") {
        const bpjsEst = Math.min(nextTotal, Math.max(0, nextNominal.bpjs));
        const insurerEst = isNonCob
          ? 0
          : Math.min(Math.max(0, nextTotal - bpjsEst), Math.max(0, nextNominal.insurer));
        const patientEst = Math.max(0, nextTotal - bpjsEst - insurerEst);
        return {
          preset_name: nextPreset,
          split_method: "NOMINAL",
          bpjs_percent: nextTotal > 0 ? Math.round((bpjsEst / nextTotal) * 100) : 0,
          insurer_percent: nextTotal > 0 ? Math.round((insurerEst / nextTotal) * 100) : 0,
          patient_percent: nextTotal > 0 ? Math.round((patientEst / nextTotal) * 100) : 0,
          total_bill: nextTotal,
          reference_tariff: nextTariff,
          bpjs_estimated: bpjsEst,
          insurer_estimated: insurerEst,
          patient_estimated: patientEst,
          is_applied: false,
        };
      }

      const bpjsEst = Math.round((nextTotal * nextPercent.bpjs) / 100);
      const insurerEst = isNonCob
        ? 0
        : Math.round((nextTotal * nextPercent.insurer) / 100);
      const patientEst = Math.max(0, nextTotal - bpjsEst - insurerEst);
      return {
        preset_name: nextPreset,
        split_method: "PERCENTAGE",
        bpjs_percent: nextPercent.bpjs,
        insurer_percent: isNonCob ? 0 : nextPercent.insurer,
        patient_percent: nextPercent.patient,
        total_bill: nextTotal,
        reference_tariff: nextTariff,
        bpjs_estimated: bpjsEst,
        insurer_estimated: insurerEst,
        patient_estimated: patientEst,
        is_applied: false,
      };
    },
    [isNonCob]
  );

  const handleScenarioChange = (value: string) => {
    setError("");
    setHasLocalEdits(true);
    if (value === "CUSTOM_NOMINAL") {
      setMethod("NOMINAL");
      setPreset("CUSTOM_NOMINAL");
      const nextResult = computeLocalSimulation(
        "NOMINAL",
        "CUSTOM_NOMINAL",
        percent,
        nominal,
        billAmount,
        tariffAmount
      );
      setResult(nextResult);
      return;
    }

    let nextPct = percent;
    if (value === "ARBITRARY_COB_30_58_12") {
      nextPct = { bpjs: 30, insurer: isNonCob ? 0 : 58, patient: isNonCob ? 70 : 12 };
    } else if (value === "BPJS_70_PATIENT_30") {
      nextPct = { bpjs: 70, insurer: 0, patient: 30 };
    } else if (value === "EQUAL_COB") {
      nextPct = { bpjs: 50, insurer: isNonCob ? 0 : 30, patient: isNonCob ? 50 : 20 };
    }

    setMethod("PERCENTAGE");
    setPreset(value);
    setPercent(nextPct);
    const nextResult = computeLocalSimulation(
      "PERCENTAGE",
      value,
      nextPct,
      nominal,
      billAmount,
      tariffAmount
    );
    setResult(nextResult);
  };

  const handleCalculate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (
      method === "PERCENTAGE" &&
      Math.abs(
        Number(percent.bpjs) +
          Number(isNonCob ? 0 : percent.insurer) +
          Number(percent.patient) -
          100
      ) > 0.000001
    ) {
      setError("Total alokasi persentase harus tepat 100%.");
      return;
    }

    const localSim = computeLocalSimulation(
      method,
      preset,
      percent,
      nominal,
      billAmount,
      tariffAmount
    );

    if (isOfflinePreview) {
      setResult(localSim);
      toast({
        title: "Simulasi alokasi diperbarui",
        description: `Proporsi ${localSim.bpjs_percent}% / ${localSim.insurer_percent}% / ${localSim.patient_percent}% dihitung pada kalkulator lokal.`,
        variant: "success",
      });
      return;
    }

    setCalculating(true);
    const body: SplitBillInput =
      method === "PERCENTAGE"
        ? {
            preset_name: preset,
            split_method: method,
            bpjs_percent: Number(percent.bpjs),
            insurer_percent: isNonCob ? 0 : Number(percent.insurer),
            patient_percent: Number(percent.patient),
          }
        : {
            preset_name: "CUSTOM_NOMINAL",
            split_method: method,
            bpjs_percent: 0,
            insurer_percent: 0,
            patient_percent: 0,
            custom_bpjs_amount: Number(nominal.bpjs),
            custom_insurer_amount: isNonCob ? 0 : Number(nominal.insurer),
          };

    try {
      const response = await calculateSplitBill(caseData.id, body);
      setResult(response.data);
      await onRefresh();
      toast({
        title: "Simulasi split bill tersimpan",
        description: "Estimasi pembagian biaya berhasil dihitung oleh backend.",
        variant: "success",
      });
    } catch (cause: unknown) {
      const message =
        cause instanceof ApiClientError
          ? cause.message
          : cause instanceof Error
            ? cause.message
            : "Simulasi gagal dihitung.";
      setError(message);
      toast({
        title: "Gagal menghitung simulasi",
        description: message,
        variant: "error",
      });
    } finally {
      setCalculating(false);
    }
  };

  const handleApply = async () => {
    if (isOfflinePreview) {
      setResult((current) =>
        current ? { ...current, is_applied: true } : current
      );
      toast({
        title: "Rincian invoice kasus diperbarui",
        description: "Simulasi split bill diterapkan pada tampilan pratinjau.",
        variant: "success",
      });
      return;
    }
    setApplying(true);
    setError("");
    try {
      await applySplitBill(caseData.id);
      setResult((current) =>
        current ? { ...current, is_applied: true } : current
      );
      await onRefresh();
      toast({
        title: "Rincian invoice kasus diperbarui",
        description: "Alokasi tersimpan dan subklaim draft telah diperbarui.",
        variant: "success",
      });
    } catch (cause: unknown) {
      const message =
        cause instanceof Error ? cause.message : "Alokasi gagal diterapkan.";
      setError(message);
      toast({
        title: "Gagal memperbarui invoice",
        description: message,
        variant: "error",
      });
    } finally {
      setApplying(false);
    }
  };

  const handleReset = () => {
    const basePreset = isNonCob ? "BPJS_70_PATIENT_30" : "ARBITRARY_COB_30_58_12";
    const basePct = isNonCob
      ? { bpjs: 70, insurer: 0, patient: 30 }
      : { bpjs: 30, insurer: 58, patient: 12 };
    const origTotal = caseData.total_hospital_bill || 125_000_000;
    const origTariff = caseData.ina_cbg_tariff || 50_000_000;

    setError("");
    setHasLocalEdits(false);
    setMethod(caseData.split_bill?.split_method ?? "PERCENTAGE");
    setPreset(caseData.split_bill?.preset_name ?? basePreset);
    setPercent(
      caseData.split_bill
        ? {
            bpjs: caseData.split_bill.bpjs_percent,
            insurer: isNonCob ? 0 : caseData.split_bill.insurer_percent,
            patient: caseData.split_bill.patient_percent,
          }
        : basePct
    );
    setBillAmount(origTotal);
    setTariffAmount(origTariff);
    setResult(
      caseData.split_bill ??
        computeLocalSimulation(
          "PERCENTAGE",
          basePreset,
          basePct,
          nominal,
          origTotal,
          origTariff
        )
    );
    toast({
      title: "Parameter dikembalikan",
      description: "Nilai parameter simulasi dikembalikan ke data awal kasus.",
      variant: "info",
    });
  };

  const displayResult =
    result ??
    computeLocalSimulation(
      method,
      preset,
      percent,
      nominal,
      billAmount,
      tariffAmount
    );

  const bpjsPct = Math.round(displayResult.bpjs_percent);
  const insurerPct = isNonCob ? 0 : Math.round(displayResult.insurer_percent);
  const patientPct = Math.max(0, 100 - bpjsPct - insurerPct);

  const maxCapAmount = Math.round(tariffAmount * 2.5);
  const maxInsurerSupplement = Math.round(tariffAmount * 1.75);

  const bpjsClaim = caseData.subclaims.find((c) => c.payer_type === "BPJS");
  const insurerClaim = caseData.subclaims.find(
    (c) => c.payer_type === "PRIVATE_INSURANCE"
  );

  const useShowcaseExact =
    isOfflinePreview &&
    isShowcaseCase &&
    !hasLocalEdits &&
    preset === "ARBITRARY_COB_30_58_12" &&
    displayResult.bpjs_estimated === 37_500_000 &&
    displayResult.insurer_estimated === 72_500_000;

  const payerBadge = (
    status: string | undefined,
    fallback: { label: string; bg: string; text: string }
  ) => {
    switch (status) {
      case "APPROVED":
        return {
          label: "Disetujui Penuh",
          bg: "bg-[#D6F2E4]",
          text: "text-[#12805F]",
        };
      case "IN_REVIEW":
        return {
          label: "Sedang Ditinjau",
          bg: "bg-[#FFE4C4]",
          text: "text-[#A8510B]",
        };
      case "SUBMITTED":
        return {
          label: "Diajukan",
          bg: "bg-[#DCE8F9]",
          text: "text-[#1F5F8B]",
        };
      case "REVISION_REQUIRED":
        return {
          label: "Perlu Revisi",
          bg: "bg-[#FCE4EA]",
          text: "text-[#D0214F]",
        };
      case "REJECTED":
        return {
          label: "Ditolak",
          bg: "bg-[#FCE4EA]",
          text: "text-[#D0214F]",
        };
      case "DRAFT":
        return {
          label: "Draft",
          bg: "bg-[#EAF0FB]",
          text: "text-[#5B6B7B]",
        };
      default:
        return fallback;
    }
  };

  const bpjsBadge = payerBadge(
    isOfflinePreview ? undefined : bpjsClaim?.status,
    { label: "Disetujui Penuh", bg: "bg-[#D6F2E4]", text: "text-[#12805F]" }
  );
  const insurerBadge = payerBadge(
    isOfflinePreview ? undefined : insurerClaim?.status,
    { label: "Sedang Ditinjau", bg: "bg-[#FFE4C4]", text: "text-[#A8510B]" }
  );
  const patientPaymentBadge = isOfflinePreview
    ? { label: "Parsial Terbayar", bg: "bg-[#DCE8F9]", text: "text-[#1F5F8B]" }
    : caseData.payment_status === "PAID"
      ? { label: "Lunas", bg: "bg-[#D6F2E4]", text: "text-[#12805F]" }
      : caseData.payment_status === "PARTIAL"
        ? {
            label: "Parsial Terbayar",
            bg: "bg-[#DCE8F9]",
            text: "text-[#1F5F8B]",
          }
        : {
            label: "Belum Dibayar",
            bg: "bg-[#FFE4C4]",
            text: "text-[#A8510B]",
          };

  const tableRows: TableRowView[] = useShowcaseExact
    ? SHOWCASE_ROWS
    : distributePortions(
        caseData.bill_items,
        displayResult.bpjs_estimated,
        displayResult.insurer_estimated
      );

  const totalBillSum = tableRows.reduce((s, r) => s + r.total, 0) || displayResult.total_bill;
  const totalBpjsSum = useShowcaseExact
    ? 37_500_000
    : displayResult.bpjs_estimated;
  const totalInsurerSum = useShowcaseExact
    ? 72_500_000
    : displayResult.insurer_estimated;
  const totalPatientSum = useShowcaseExact
    ? 15_000_000
    : displayResult.patient_estimated;

  const isBalanced =
    totalBpjsSum + totalInsurerSum + totalPatientSum === totalBillSum;

  const bpjsApprovedLive = useShowcaseExact
    ? 37_500_000
    : bpjsClaim?.status === "APPROVED"
      ? bpjsClaim.approved_amount
      : 0;

  const insurerApprovedPreview = useShowcaseExact
    ? 70_000_000
    : insurerClaim?.status === "APPROVED"
      ? insurerClaim.approved_amount
      : 0;

  const patientAfterReview = useShowcaseExact
    ? 17_500_000
    : displayResult.patient_final_excess ??
      Math.max(
        0,
        totalBillSum -
          (bpjsClaim?.status === "APPROVED"
            ? bpjsApprovedLive
            : totalBpjsSum) -
          (insurerClaim?.status === "APPROVED"
            ? insurerApprovedPreview
            : totalInsurerSum)
      );

  return (
    <div className="space-y-[16px]">
      {/* BARIS ATAS: 2 KARTU */}
      <div className="grid grid-cols-1 items-stretch gap-[14px] lg:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)]">
        {/* KARTU KIRI: Parameter Tagihan & Skenario Simulasi */}
        <section className="flex flex-col rounded-[12px] border border-[#E3EAF5] bg-white p-[16px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
          <header className="flex items-center justify-between gap-2 pb-[12px]">
            <div className="flex items-center gap-[7px]">
              <SlidersHorizontal
                className="h-[13.5px] w-[13.5px] shrink-0 text-[#0B3A5B]"
                strokeWidth={2}
              />
              <h2 className="text-[13px] font-bold tracking-[-0.01em] text-[#0B3A5B]">
                Parameter Tagihan &amp; Skenario Simulasi
              </h2>
            </div>

            <span className="shrink-0 rounded-full bg-[#EAF0FB] px-[9px] py-[3px] text-[9.5px] font-bold text-[#0B3A5B]">
              Tipe: Kelas 1 &rarr; {caseData.entitled_class || "Eksekutif"}
            </span>
          </header>

          <form
            id="split-bill-calculation-form"
            onSubmit={handleCalculate}
            className="flex flex-1 flex-col"
          >
            {/* Skenario Regulasi Aktif */}
            <div>
              <label
                htmlFor="scenario-select"
                className="mb-[6px] block text-[11px] font-bold text-[#0B3A5B]"
              >
                Skenario Regulasi Aktif
              </label>
              <div className="relative">
                <select
                  id="scenario-select"
                  value={method === "NOMINAL" ? "CUSTOM_NOMINAL" : preset}
                  onChange={(e) => handleScenarioChange(e.target.value)}
                  className="h-[36px] w-full appearance-none rounded-[8px] border border-[#E3EAF5] bg-[#F6F8FE] pl-[12px] pr-[30px] text-[11px] font-medium text-[#0B3A5B] outline-none transition-colors focus:border-[#154B6B] cursor-pointer"
                >
                  <option value="ARBITRARY_COB_30_58_12">
                    Skenario Permenkes CoB 250% (Standard Hospital Executive Class)
                  </option>
                  <option value="BPJS_70_PATIENT_30">
                    Skenario BPJS 70% · Pasien 30% (Non-CoB)
                  </option>
                  {!isNonCob && (
                    <option value="EQUAL_COB">
                      Skenario CoB Berimbang (50% / 30% / 20%)
                    </option>
                  )}
                  <option value="CUSTOM">Skenario Persentase Kustom</option>
                  <option value="CUSTOM_NOMINAL">Skenario Nominal Manual</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-[10px] top-1/2 h-[13px] w-[13px] -translate-y-1/2 text-[#5B6B7B]"
                  strokeWidth={2}
                />
              </div>
            </div>

            {/* 2 KOLOM INPUT NOMINAL — intentionally items-start so wrapped right label offsets input ~10px lower */}
            <div className="mt-[13px] grid grid-cols-1 items-start gap-[12px] sm:grid-cols-2">
              <div>
                <div className="mb-[6px] flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="real-bill-input"
                    className="text-[11px] font-bold leading-[1.3] text-[#0B3A5B]"
                  >
                    Total Tagihan RS (Real Bill)
                  </label>
                  <span className="shrink-0 text-[9.5px] font-semibold text-[#D0214F]">
                    Akrual Billing
                  </span>
                </div>
                <div className="flex h-[36px] items-center rounded-[8px] border border-[#E3EAF5] bg-[#F6F8FE] px-[10px]">
                  <span className="mr-[6px] text-[10.5px] font-medium text-[#9AA7B5]">
                    Rp
                  </span>
                  <input
                    id="real-bill-input"
                    type="text"
                    inputMode="numeric"
                    value={formatNumberID(billAmount)}
                    onChange={(e) => {
                      const next = parseNumericInput(e.target.value);
                      setBillAmount(next);
                      setHasLocalEdits(true);
                      setResult(
                        computeLocalSimulation(
                          method,
                          preset,
                          percent,
                          nominal,
                          next,
                          tariffAmount
                        )
                      );
                    }}
                    className="w-full bg-transparent text-[11.5px] font-semibold text-[#0B3A5B] outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-[6px] flex items-start justify-between gap-2">
                  <label
                    htmlFor="jkn-tariff-input"
                    className="max-w-[138px] text-[11px] font-bold leading-[1.28] text-[#0B3A5B]"
                  >
                    Tarif JKN / Ina-CBGs Basis
                  </label>
                  <span className="max-w-[65px] text-right text-[9.5px] font-medium leading-[1.25] text-[#5B6B7B]">
                    Kemenkes Reference
                  </span>
                </div>
                <div className="flex h-[36px] items-center rounded-[8px] border border-[#E3EAF5] bg-[#F6F8FE] px-[10px]">
                  <span className="mr-[6px] text-[10.5px] font-medium text-[#9AA7B5]">
                    Rp
                  </span>
                  <input
                    id="jkn-tariff-input"
                    type="text"
                    inputMode="numeric"
                    value={formatNumberID(tariffAmount)}
                    onChange={(e) => {
                      const next = parseNumericInput(e.target.value);
                      setTariffAmount(next);
                      setHasLocalEdits(true);
                      setResult(
                        computeLocalSimulation(
                          method,
                          preset,
                          percent,
                          nominal,
                          billAmount,
                          next
                        )
                      );
                    }}
                    className="w-full bg-transparent text-[11.5px] font-semibold text-[#0B3A5B] outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Kustom inputs muncul hanya jika mode CUSTOM / CUSTOM_NOMINAL */}
            {method === "PERCENTAGE" && preset === "CUSTOM" && (
              <div className="mt-[10px] grid grid-cols-3 gap-[8px]">
                <label className="block">
                  <span className="mb-[4px] block text-[10px] font-bold text-[#0B3A5B]">
                    BPJS (%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={percent.bpjs}
                    onChange={(e) => {
                      const nextPct = {
                        ...percent,
                        bpjs: Number(e.target.value) || 0,
                      };
                      setPercent(nextPct);
                      setHasLocalEdits(true);
                      setResult(
                        computeLocalSimulation(
                          "PERCENTAGE",
                          "CUSTOM",
                          nextPct,
                          nominal,
                          billAmount,
                          tariffAmount
                        )
                      );
                    }}
                    className="h-[32px] w-full rounded-[7px] border border-[#E3EAF5] bg-[#F6F8FE] px-[9px] text-[11px] font-semibold text-[#0B3A5B] outline-none focus:border-[#154B6B]"
                  />
                </label>
                <label className="block">
                  <span className="mb-[4px] block text-[10px] font-bold text-[#0B3A5B]">
                    Asuransi (%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={isNonCob}
                    value={isNonCob ? 0 : percent.insurer}
                    onChange={(e) => {
                      const nextPct = {
                        ...percent,
                        insurer: Number(e.target.value) || 0,
                      };
                      setPercent(nextPct);
                      setHasLocalEdits(true);
                      setResult(
                        computeLocalSimulation(
                          "PERCENTAGE",
                          "CUSTOM",
                          nextPct,
                          nominal,
                          billAmount,
                          tariffAmount
                        )
                      );
                    }}
                    className="h-[32px] w-full rounded-[7px] border border-[#E3EAF5] bg-[#F6F8FE] px-[9px] text-[11px] font-semibold text-[#0B3A5B] outline-none focus:border-[#154B6B] disabled:opacity-60"
                  />
                </label>
                <label className="block">
                  <span className="mb-[4px] block text-[10px] font-bold text-[#0B3A5B]">
                    Pasien (%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={percent.patient}
                    onChange={(e) => {
                      const nextPct = {
                        ...percent,
                        patient: Number(e.target.value) || 0,
                      };
                      setPercent(nextPct);
                      setHasLocalEdits(true);
                      setResult(
                        computeLocalSimulation(
                          "PERCENTAGE",
                          "CUSTOM",
                          nextPct,
                          nominal,
                          billAmount,
                          tariffAmount
                        )
                      );
                    }}
                    className="h-[32px] w-full rounded-[7px] border border-[#E3EAF5] bg-[#F6F8FE] px-[9px] text-[11px] font-semibold text-[#0B3A5B] outline-none focus:border-[#154B6B]"
                  />
                </label>
              </div>
            )}

            {method === "NOMINAL" && (
              <div className="mt-[10px] grid grid-cols-2 gap-[8px]">
                <label className="block">
                  <span className="mb-[4px] block text-[10px] font-bold text-[#0B3A5B]">
                    Nominal BPJS (Rp)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatNumberID(nominal.bpjs)}
                    onChange={(e) => {
                      const nextNom = {
                        ...nominal,
                        bpjs: parseNumericInput(e.target.value),
                      };
                      setNominal(nextNom);
                      setHasLocalEdits(true);
                      setResult(
                        computeLocalSimulation(
                          "NOMINAL",
                          "CUSTOM_NOMINAL",
                          percent,
                          nextNom,
                          billAmount,
                          tariffAmount
                        )
                      );
                    }}
                    className="h-[32px] w-full rounded-[7px] border border-[#E3EAF5] bg-[#F6F8FE] px-[9px] text-[11px] font-semibold text-[#0B3A5B] outline-none focus:border-[#154B6B]"
                  />
                </label>
                <label className="block">
                  <span className="mb-[4px] block text-[10px] font-bold text-[#0B3A5B]">
                    Nominal Asuransi (Rp)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={isNonCob}
                    value={formatNumberID(isNonCob ? 0 : nominal.insurer)}
                    onChange={(e) => {
                      const nextNom = {
                        ...nominal,
                        insurer: parseNumericInput(e.target.value),
                      };
                      setNominal(nextNom);
                      setHasLocalEdits(true);
                      setResult(
                        computeLocalSimulation(
                          "NOMINAL",
                          "CUSTOM_NOMINAL",
                          percent,
                          nextNom,
                          billAmount,
                          tariffAmount
                        )
                      );
                    }}
                    className="h-[32px] w-full rounded-[7px] border border-[#E3EAF5] bg-[#F6F8FE] px-[9px] text-[11px] font-semibold text-[#0B3A5B] outline-none focus:border-[#154B6B] disabled:opacity-60"
                  />
                </label>
              </div>
            )}

            {/* Kotak Info Batas Maksimum Tagihan RS */}
            <div className="mt-[13px] flex flex-wrap items-center justify-between gap-[10px] rounded-[9px] bg-[#EAF0FB] px-[12px] py-[11px]">
              <div className="flex max-w-[200px] items-start gap-[7px]">
                <ShieldCheck
                  className="mt-[1px] h-[14px] w-[14px] shrink-0 text-[#0B3A5B]"
                  strokeWidth={2}
                />
                <span className="text-[10.5px] font-semibold leading-[1.35] text-[#0B3A5B]">
                  Batas Maksimum Tagihan RS Sesuai Kaidah:
                </span>
              </div>
              <div className="max-w-[228px] leading-[1.25]">
                <span className="text-[14.5px] font-extrabold tracking-[-0.01em] text-[#0B3A5B]">
                  {formatRp(maxCapAmount)}
                </span>{" "}
                <span className="text-[10px] font-medium text-[#5B6B7B]">
                  (250% dari Tarif
                  <br />
                  JKN)
                </span>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-[10px] rounded-[8px] bg-[#FCE4EA] px-[10px] py-[7px] text-[10.5px] font-semibold text-[#D0214F]"
              >
                {error}
              </div>
            )}

            {/* Footer Kiri Card */}
            <div className="mt-auto flex items-center justify-between gap-2 pt-[26px]">
              <div className="inline-flex items-center gap-[5px] text-[10px] font-semibold text-[#12805F]">
                <RefreshCw
                  className="h-[11.5px] w-[11.5px] text-[#1E9E6A]"
                  strokeWidth={2.2}
                />
                <span>Sinkronisasi otomatis aktif</span>
              </div>

              <button
                type="submit"
                disabled={calculating}
                className="inline-flex items-center gap-[6px] rounded-[8px] border border-[#DCE8F9] bg-[#EAF0FB] px-[12px] py-[7px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9] disabled:opacity-60 cursor-pointer"
              >
                <Calculator className="h-[12.5px] w-[12.5px]" strokeWidth={2} />
                <span>
                  {calculating ? "Menghitung..." : "Hitung Ulang Alokasi"}
                </span>
              </button>
            </div>
          </form>
        </section>

        {/* KARTU KANAN: Aturan Formula Skenario Diterapkan */}
        <section className="flex flex-col rounded-[12px] border border-[#E3EAF5] bg-white p-[16px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
          <header className="flex items-center gap-[7px] pb-[12px]">
            <Zap
              className="h-[13.5px] w-[13.5px] shrink-0 text-[#0B3A5B]"
              strokeWidth={2}
            />
            <h2 className="text-[13px] font-bold tracking-[-0.01em] text-[#0B3A5B]">
              Aturan Formula Skenario Diterapkan
            </h2>
          </header>

          <div className="flex flex-1 flex-col gap-[9px]">
            {/* Item 1 */}
            <div className="flex items-start gap-[9px] rounded-[9px] bg-[#F2F6FD] px-[11px] py-[10px]">
              <span className="mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] bg-[#0B3A5B] text-[9.5px] font-bold text-white">
                1
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10.5px] font-bold leading-[1.3] text-[#0B3A5B]">
                    Formula BPJS Kesehatan (Tier 1)
                  </span>
                  <span className="shrink-0 text-[11px] font-extrabold text-[#0B3A5B]">
                    {formatRp(totalBpjsSum)}
                  </span>
                </div>
                <p className="mt-[3px] text-[10px] leading-[1.4] text-[#5B6B7B]">
                  75% x Tarif Ina-CBGs ({formatRp(tariffAmount)}) untuk kenaikan
                  kelas VIP/Eksekutif.
                </p>
              </div>
            </div>

            {/* Item 2 */}
            <div className="flex items-start gap-[9px] rounded-[9px] bg-[#FDF1F5] px-[11px] py-[10px]">
              <span className="mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] bg-[#B91C4F] text-[9.5px] font-bold text-white">
                2
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="max-w-[138px] text-[10.5px] font-bold leading-[1.28] text-[#0B3A5B]">
                    Porsi Maks. Asuransi Tambahan
                  </span>
                  <span className="shrink-0 text-right text-[11px] font-extrabold leading-[1.22] text-[#B91C4F]">
                    Maks. Rp
                    <br />
                    {formatNumberID(maxInsurerSupplement)}
                  </span>
                </div>
                <p className="mt-[3px] text-[10px] leading-[1.4] text-[#5B6B7B]">
                  Maksimal 175% dari Tarif JKN Ina-CBGs atau hingga sisa batas
                  riil tagihan.
                </p>
              </div>
            </div>

            {/* Item 3 */}
            <div className="flex items-start gap-[9px] rounded-[9px] bg-[#FFF8EE] px-[11px] py-[10px]">
              <span className="mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] bg-[#6B4208] text-[9.5px] font-bold text-white">
                3
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10.5px] font-bold leading-[1.3] text-[#0B3A5B]">
                    Limit Polis Asuransi Pasien
                  </span>
                  <span className="shrink-0 text-[11px] font-extrabold text-[#0B3A5B]">
                    Rp 75.000.000
                  </span>
                </div>
                <p className="mt-[3px] text-[10px] leading-[1.4] text-[#5B6B7B]">
                  Polis Sehat Sentosa Gold (Plafon per Kasus Bedah Intervensi).
                </p>
              </div>
            </div>

            {/* Info Box */}
            <div className="mt-auto flex items-start gap-[8px] rounded-[9px] border border-[#DCE8F9] bg-[#EAF0FB] px-[11px] py-[10px]">
              <Info
                className="mt-[1px] h-[13px] w-[13px] shrink-0 text-[#1F5F8B]"
                strokeWidth={2}
              />
              <p className="text-[10px] leading-[1.4] text-[#1F5F8B]">
                Hasil merupakan estimasi berbasis aturan simulasi skenario yang
                dapat disesuaikan secara langsung oleh Administrator Sistem.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* BARIS TENGAH: Visualisasi Proporsi Alokasi Tagihan */}
      <section className="rounded-[12px] border border-[#E3EAF5] bg-white p-[16px] shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
        <header className="mb-[10px] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-[7px]">
            <PieChart
              className="h-[14px] w-[14px] text-[#0B3A5B]"
              strokeWidth={2}
            />
            <h2 className="text-[13px] font-bold tracking-[-0.01em] text-[#0B3A5B]">
              Visualisasi Proporsi Alokasi Tagihan
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-[12px] text-[10px] font-bold text-[#0B3A5B]">
            <span className="inline-flex items-center gap-[5px]">
              <span className="h-[8px] w-[8px] rounded-[2px] bg-[#0B3A5B]" />
              BPJS Kesehatan ({bpjsPct}%)
            </span>
            {!isNonCob && (
              <span className="inline-flex items-center gap-[5px]">
                <span className="h-[8px] w-[8px] rounded-[2px] bg-[#B91C4F]" />
                Asuransi Swasta ({insurerPct}%)
              </span>
            )}
            <span className="inline-flex items-center gap-[5px]">
              <span className="h-[8px] w-[8px] rounded-[2px] bg-[#D9730D]" />
              Pasien / Co-Pay ({patientPct}%)
            </span>
          </div>
        </header>

        {/* Bar Horizontal Bertumpuk */}
        <div
          className="flex h-[24px] w-full overflow-hidden rounded-[10px] bg-[#EAF0FB]"
          aria-label={`Proporsi BPJS ${bpjsPct}%, Asuransi ${insurerPct}%, Pasien ${patientPct}%`}
        >
          {bpjsPct > 0 && (
            <div
              className="flex min-w-0 items-center justify-center truncate bg-[#0B3A5B] px-1.5 text-[10px] font-bold text-white"
              style={{ width: `${bpjsPct}%` }}
            >
              {bpjsPct >= 8
                ? `${bpjsPct}% (${formatJutaShort(totalBpjsSum)})`
                : ""}
            </div>
          )}
          {!isNonCob && insurerPct > 0 && (
            <div
              className="flex min-w-0 items-center justify-center truncate bg-[#B91C4F] px-1.5 text-[10px] font-bold text-white"
              style={{ width: `${insurerPct}%` }}
            >
              {insurerPct >= 8
                ? `${insurerPct}% (${formatJutaShort(totalInsurerSum)})`
                : ""}
            </div>
          )}
          {patientPct > 0 && (
            <div
              className="flex min-w-0 items-center justify-center truncate bg-[#D9730D] px-1.5 text-[10px] font-bold text-white"
              style={{ width: `${patientPct}%` }}
            >
              {patientPct >= 8
                ? `${patientPct}% (${formatJutaShort(totalPatientSum)})`
                : ""}
            </div>
          )}
        </div>

        <div className="mt-[5px] flex items-center justify-between text-[10px]">
          <span className="text-[#9AA7B5]">Rp 0</span>
          <span className="font-bold text-[#0B3A5B]">
            Total Akumulasi: {formatRp(totalBillSum)}
          </span>
        </div>

        {/* 3 KARTU RINGKASAN PENJAMIN */}
        <div className="mt-[12px] grid grid-cols-1 gap-[12px] md:grid-cols-3">
          {/* Kartu 1: PENJAMIN PRIMER */}
          <div className="flex flex-col justify-between rounded-[10px] border border-[#E3EAF5] bg-[#F8FAFE] p-[12px]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.04em] text-[#0B3A5B]">
                  PENJAMIN PRIMER
                </span>
                <span
                  className={`inline-flex items-center gap-[4px] rounded-full px-[8px] py-[2.5px] text-[9.5px] font-bold ${bpjsBadge.bg} ${bpjsBadge.text}`}
                >
                  <CheckCircle2
                    className="h-[10px] w-[10px]"
                    strokeWidth={2.3}
                  />
                  {bpjsBadge.label}
                </span>
              </div>

              <h3 className="mt-[6px] text-[13.5px] font-bold leading-[1.25] text-[#0B3A5B]">
                {bpjsClaim?.payer_name || "BPJS Kesehatan"}
              </h3>
              <p className="mt-[2px] text-[10px] text-[#5B6B7B]">
                Klaim Ina-CBGs Kateterisasi Jantung
              </p>

              <div className="mt-[10px] space-y-[4px] border-b border-[#E3EAF5] pb-[8px] text-[10px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5B6B7B]">Estimasi Simulasi:</span>
                  <span className="font-extrabold text-[#0B3A5B]">
                    {formatRp(totalBpjsSum)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5B6B7B]">Disetujui Penjamin:</span>
                  <span className="font-extrabold text-[#0B3A5B]">
                    {formatRp(bpjsApprovedLive)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-[8px] flex items-start justify-between gap-2 rounded-[7px] bg-white px-[9px] py-[7px] text-[9.5px]">
              <span className="max-w-[72px] leading-[1.25] text-[#5B6B7B]">
                Status Pembayaran:
              </span>
              <span className="text-right font-bold leading-[1.25] text-[#0B3A5B]">
                {bpjsClaim?.status === "APPROVED" || useShowcaseExact
                  ? "Menunggu Jadwal Transfer RS"
                  : "Menunggu Persetujuan BPJS"}
              </span>
            </div>
          </div>

          {/* Kartu 2: PENJAMIN SEKUNDER */}
          <div className="flex flex-col justify-between rounded-[10px] border border-[#E3EAF5] bg-[#F8FAFE] p-[12px]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.04em] text-[#B91C4F]">
                  PENJAMIN SEKUNDER
                </span>
                <span
                  className={`inline-flex items-center gap-[4px] rounded-full px-[8px] py-[2.5px] text-[9.5px] font-bold ${insurerBadge.bg} ${insurerBadge.text}`}
                >
                  <Hourglass
                    className="h-[10px] w-[10px]"
                    strokeWidth={2.3}
                  />
                  {insurerBadge.label}
                </span>
              </div>

              <h3 className="mt-[6px] text-[13.5px] font-bold leading-[1.25] text-[#0B3A5B]">
                {insurerClaim?.payer_name || "Asuransi Sehat Sentosa"}
              </h3>
              <p className="mt-[2px] text-[10px] text-[#5B6B7B]">
                Polis Gold #SS-99201-AUR
              </p>

              <div className="mt-[10px] space-y-[4px] border-b border-[#E3EAF5] pb-[8px] text-[10px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5B6B7B]">Estimasi Simulasi:</span>
                  <span className="font-extrabold text-[#0B3A5B]">
                    {formatRp(totalInsurerSum)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5B6B7B]">Disetujui Penjamin:</span>
                  <span className="font-extrabold text-[#B91C4F]">
                    {formatRp(insurerApprovedPreview)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-[8px] flex items-start justify-between gap-2 rounded-[7px] bg-white px-[9px] py-[7px] text-[9.5px]">
              <span className="max-w-[72px] leading-[1.25] text-[#5B6B7B]">
                Status Pembayaran:
              </span>
              <span className="text-right font-bold leading-[1.25] text-[#0B3A5B]">
                {insurerClaim?.status === "APPROVED"
                  ? "Siap Dicatat Pembayaran"
                  : useShowcaseExact
                    ? "Belum Dicatat (Koreksi Kamar)"
                    : "Menunggu Adjudikasi Asuransi"}
              </span>
            </div>
          </div>

          {/* Kartu 3: TANGGUNGAN PRIBADI */}
          <div className="flex flex-col justify-between rounded-[10px] border border-[#E3EAF5] bg-[#F8FAFE] p-[12px]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.04em] text-[#C2570C]">
                  TANGGUNGAN PRIBADI
                </span>
                <span
                  className={`inline-flex items-center gap-[4px] rounded-full px-[8px] py-[2.5px] text-[9.5px] font-bold ${patientPaymentBadge.bg} ${patientPaymentBadge.text}`}
                >
                  <Wallet className="h-[10px] w-[10px]" strokeWidth={2.2} />
                  {patientPaymentBadge.label}
                </span>
              </div>

              <h3 className="mt-[6px] text-[13.5px] font-bold leading-[1.25] text-[#0B3A5B]">
                Tanggungan Pasien (Co-Pay)
              </h3>
              <p className="mt-[2px] text-[10px] text-[#5B6B7B]">
                Selisih Kelas &amp; Biaya Non-Medis
              </p>

              <div className="mt-[10px] space-y-[4px] border-b border-[#E3EAF5] pb-[8px] text-[10px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5B6B7B]">Estimasi Awal:</span>
                  <span className="font-extrabold text-[#0B3A5B]">
                    {formatRp(totalPatientSum)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5B6B7B]">Setelah Review Penjamin:</span>
                  <span className="font-extrabold text-[#C2570C]">
                    {formatRp(patientAfterReview)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-[8px] flex items-start justify-between gap-2 rounded-[7px] bg-white px-[9px] py-[7px] text-[9.5px]">
              <span className="max-w-[58px] leading-[1.25] text-[#5B6B7B]">
                Deposit Awal:
              </span>
              <span className="text-right font-bold leading-[1.25] text-[#0B3A5B]">
                Rp 5.000.000 (Sisa{" "}
                {formatRp(Math.max(0, patientAfterReview - 5_000_000))})
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* BARIS BAWAH: Tabel Rincian Alokasi Komponen Biaya */}
      <section className="overflow-hidden rounded-[12px] border border-[#E3EAF5] bg-white shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3EAF5] px-[16px] py-[13px]">
          <div className="flex items-center gap-[7px]">
            <Table2
              className="h-[14px] w-[14px] text-[#0B3A5B]"
              strokeWidth={2}
            />
            <h2 className="text-[13px] font-bold tracking-[-0.01em] text-[#0B3A5B]">
              Tabel Rincian Alokasi Komponen Biaya
            </h2>
          </div>

          <div className="inline-flex items-center gap-[6px] text-[10px] text-[#5B6B7B]">
            <span>Mata Uang: IDR (Rupiah)</span>
            <ListFilter
              className="h-[12px] w-[12px] text-[#5B6B7B]"
              strokeWidth={2}
            />
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse">
            <thead>
              <tr className="border-b border-[#E3EAF5] bg-[#F6F8FE] text-[9.5px] font-bold uppercase tracking-[0.03em]">
                <th className="py-[10px] pl-[16px] pr-[8px] text-left text-[#5B6B7B]">
                  NO
                </th>
                <th className="px-[10px] py-[10px] text-left text-[#5B6B7B]">
                  KOMPONEN TINDAKAN &amp; LAYANAN MEDIS
                </th>
                <th className="px-[10px] py-[10px] text-right text-[#5B6B7B]">
                  TOTAL BIAYA RS
                </th>
                <th className="px-[10px] py-[10px] text-right leading-[1.2] text-[#0B3A5B]">
                  PORSI BPJS
                  <br />
                  (PAYER 1)
                </th>
                {!isNonCob && (
                  <th className="px-[10px] py-[10px] text-right leading-[1.2] text-[#B91C4F]">
                    PORSI ASURANSI
                    <br />
                    (PAYER 2)
                  </th>
                )}
                <th className="px-[10px] py-[10px] text-right leading-[1.2] text-[#C2570C]">
                  TANGGUNGAN
                  <br />
                  PASIEN
                </th>
                <th className="py-[10px] pl-[10px] pr-[16px] text-center text-[#5B6B7B]">
                  STATUS VALIDASI
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EEF2F6]">
              {tableRows.map((row) => {
                const pillToneClass =
                  row.badgeTone === "green"
                    ? "bg-[#D6F2E4] text-[#12805F]"
                    : row.badgeTone === "amber"
                      ? "bg-[#FFF3CC] text-[#A8510B]"
                      : "bg-[#EAF0FB] text-[#0B3A5B]";
                const isMultiLineBadge = row.badgeLines.length === 2;

                return (
                  <tr key={row.no} className="bg-white">
                    <td className="py-[13px] pl-[16px] pr-[8px] text-[11px] font-semibold text-[#5B6B7B]">
                      {row.no}
                    </td>
                    <td className="px-[10px] py-[13px]">
                      <div className="text-[11.5px] font-bold leading-[1.3] text-[#0B3A5B]">
                        {row.title}
                      </div>
                      <div className="mt-[2px] text-[9.5px] leading-[1.35] text-[#5B6B7B]">
                        {row.subtitle}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-[10px] py-[13px] text-right text-[12px] font-medium tabular-nums text-[#0B3A5B]">
                      {formatRp(row.total)}
                    </td>
                    <td className="whitespace-nowrap px-[10px] py-[13px] text-right text-[12px] font-medium tabular-nums text-[#0B3A5B]">
                      {formatRp(row.bpjs)}
                    </td>
                    {!isNonCob && (
                      <td className="whitespace-nowrap px-[10px] py-[13px] text-right text-[12px] font-semibold tabular-nums text-[#B91C4F]">
                        {formatRp(row.insurer)}
                      </td>
                    )}
                    <td
                      className={`whitespace-nowrap px-[10px] py-[13px] text-right text-[12px] tabular-nums ${
                        row.patient === 0
                          ? "font-medium text-[#5B6B7B]"
                          : "font-semibold text-[#C2570C]"
                      }`}
                    >
                      {formatRp(row.patient)}
                    </td>
                    <td className="py-[13px] pl-[10px] pr-[16px] text-center">
                      <span
                        className={`inline-block text-center text-[9.5px] font-bold ${pillToneClass} ${
                          isMultiLineBadge
                            ? "rounded-[10px] px-[10px] py-[4px] leading-[1.2]"
                            : "whitespace-nowrap rounded-full px-[10px] py-[3.5px] leading-[1.2]"
                        }`}
                      >
                        {row.badgeLines.length === 2 ? (
                          <>
                            {row.badgeLines[0]}
                            <br />
                            {row.badgeLines[1]}
                          </>
                        ) : (
                          row.badgeLines[0]
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot>
              <tr className="border-t border-[#D6E3F5] bg-[#EAF0FB]">
                <td
                  colSpan={2}
                  className="py-[11px] pl-[16px] pr-[10px] text-right text-[10px] font-extrabold uppercase leading-[1.28] tracking-[0.03em] text-[#0B3A5B]"
                >
                  TOTAL AKUMULASI PEMBAGIAN
                  <br />
                  BIAYA:
                </td>
                <td className="px-[10px] py-[11px] text-right text-[13.5px] font-extrabold leading-[1.18] tabular-nums text-[#0B3A5B]">
                  Rp
                  <br />
                  {formatNumberID(totalBillSum)}
                </td>
                <td className="px-[10px] py-[11px] text-right text-[13.5px] font-extrabold leading-[1.18] tabular-nums text-[#0B3A5B]">
                  Rp
                  <br />
                  {formatNumberID(totalBpjsSum)}
                </td>
                {!isNonCob && (
                  <td className="whitespace-nowrap px-[10px] py-[11px] text-right text-[13.5px] font-extrabold tabular-nums text-[#B91C4F]">
                    {formatRp(totalInsurerSum)}
                  </td>
                )}
                <td className="px-[10px] py-[11px] text-right text-[13.5px] font-extrabold leading-[1.18] tabular-nums text-[#C2570C]">
                  Rp
                  <br />
                  {formatNumberID(totalPatientSum)}
                </td>
                <td className="py-[11px] pl-[8px] pr-[16px] text-center">
                  <span className="inline-flex items-center gap-[4px] text-[10.5px] font-bold text-[#12805F]">
                    <CheckCircle2
                      className="h-[12px] w-[12px] shrink-0 text-[#12805F]"
                      strokeWidth={2.2}
                    />
                    {isBalanced ? "Seimbang" : "Periksa"}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Footer Tabel */}
        <div className="flex flex-col gap-3 border-t border-[#E3EAF5] bg-white px-[16px] py-[12px] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-[8px]">
            <CheckSquare
              className="mt-[1px] h-[14px] w-[14px] shrink-0 text-[#0B3A5B]"
              strokeWidth={2}
            />
            <div>
              <div className="text-[11px] font-bold leading-[1.3] text-[#0B3A5B]">
                Audit Kepatuhan Rumah Sakit
              </div>
              <p className="text-[10px] leading-[1.35] text-[#5B6B7B]">
                Perhitungan ini telah diverifikasi oleh Koordinator Billing
                Rumah Sakit (Siti Rahmawati, S.Kep).
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-[8px]">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-[7px] border border-[#DCE5F0] bg-white px-[14px] py-[7px] text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#F6F8FE] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={applying}
              onClick={() => void handleApply()}
              className="inline-flex items-center gap-[6px] rounded-[7px] bg-[#154B6B] px-[14px] py-[7px] text-[11px] font-bold text-white transition-colors hover:bg-[#0B3A5B] disabled:opacity-60 cursor-pointer"
            >
              <FileCheck2 className="h-[13px] w-[13px]" strokeWidth={2} />
              <span>
                {applying ? "Memperbarui..." : "Perbarui Rincian Invoice Kasus"}
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
