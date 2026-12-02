"use client";

import * as React from "react";
import { BriefcaseMedical, ChevronDown, FileDown, Save } from "lucide-react";
import { useWorkspace } from "@/components/layout";
import { peekApiCache } from "@/lib/api";
import { getCase, listCases } from "@/lib/api/cases";
import { getAccessToken } from "@/lib/auth/token";
import type { ApiListResponse, ApiSuccessResponse } from "@/types/api";
import type { CaseDetail, CaseListItem } from "@/types/case";
import { SplitBillPanel } from "./case/split-bill-panel";

const SHOWCASE_CASE: CaseDetail = {
  id: 1,
  case_number: "KAS-2026-001",
  patient: {
    id: 1,
    patient_code: "PAT-2026-001",
    full_name: "Aulia Ramadhani",
    nik: "3171092837480001",
  },
  care_type: "RAWAT_INAP",
  room_name: "Paviliun Kartika (Bed 402-A)",
  entitled_class: "Eksekutif",
  dpjp_name: "dr. Hendra Wicaksono, Sp.JP(K)",
  admission_date: "2026-10-12",
  discharge_date: "2026-10-16",
  diagnosis_icd10: "I20.0",
  diagnosis_desc: "Unstable Angina Pectoris",
  procedure_icd9: "00.66",
  procedure_desc: "PTCA / Stent",
  ina_cbg_code: "I-4-10-II",
  ina_cbg_tariff: 50_000_000,
  total_hospital_bill: 125_000_000,
  simulation_mode: "COB",
  workflow_step: 2,
  coordination_status: "IN_PROGRESS",
  payment_status: "PARTIAL",
  discharge_documents_complete: true,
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
      subclaim_code: "SUB-BPJS-001",
      payer_type: "BPJS",
      payer_name: "BPJS Kesehatan",
      requested_amount: 37_500_000,
      approved_amount: 37_500_000,
      status: "APPROVED",
    },
    {
      id: 2,
      subclaim_code: "SUB-AST-002",
      payer_type: "PRIVATE_INSURANCE",
      payer_name: "Asuransi Sehat Sentosa",
      requested_amount: 72_500_000,
      approved_amount: 70_000_000,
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
    is_applied: false,
  },
  communications: [],
  activities: [],
};

export function ClaimCoordinationPage() {
  const { searchQuery } = useWorkspace();
  const initialCasesCache = peekApiCache<ApiListResponse<CaseListItem>>(
    "/api/cases",
    { page: 1, limit: 50, tab: "ALL", q: searchQuery }
  );
  const initialFirstId = initialCasesCache?.data?.[0]?.id ?? null;
  const initialDetailCache =
    initialFirstId !== null
      ? peekApiCache<ApiSuccessResponse<CaseDetail>>(
          `/api/cases/${initialFirstId}`
        )
      : undefined;

  const [cases, setCases] = React.useState<CaseListItem[]>(
    () => initialCasesCache?.data ?? []
  );
  const [selectedCaseId, setSelectedCaseId] = React.useState<number | null>(
    initialFirstId
  );
  const [caseData, setCaseData] = React.useState<CaseDetail | null>(
    () => initialDetailCache?.data ?? null
  );
  const [isOfflinePreview, setIsOfflinePreview] = React.useState<boolean>(
    () => !getAccessToken() || !initialDetailCache?.data
  );
  const [caseMenuOpen, setCaseMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!getAccessToken()) {
      setIsOfflinePreview(true);
      return;
    }

    let active = true;
    listCases({ page: 1, limit: 50, tab: "ALL", q: searchQuery })
      .then((response) => {
        if (!active) return;
        const availableCases = response.data ?? [];
        setCases(availableCases);
        setSelectedCaseId((current) =>
          current && availableCases.some((item) => item.id === current)
            ? current
            : (availableCases[0]?.id ?? null)
        );
      })
      .catch(() => {
        if (!active) return;
        setIsOfflinePreview(true);
      });

    return () => {
      active = false;
    };
  }, [searchQuery]);

  const refreshCase = React.useCallback(async () => {
    if (selectedCaseId === null || !getAccessToken()) return;
    const response = await getCase(selectedCaseId);
    if (response.data) {
      setCaseData(response.data);
      setIsOfflinePreview(false);
    }
  }, [selectedCaseId]);

  React.useEffect(() => {
    if (selectedCaseId === null || !getAccessToken()) return;
    let active = true;

    getCase(selectedCaseId)
      .then((response) => {
        if (!active || !response.data) return;
        setCaseData(response.data);
        setIsOfflinePreview(false);
      })
      .catch(() => {
        if (!active) return;
        setIsOfflinePreview(true);
      });

    return () => {
      active = false;
    };
  }, [selectedCaseId]);

  const activeCase = caseData ?? SHOWCASE_CASE;
  const serviceTitle =
    activeCase.care_type === "RAWAT_JALAN"
      ? "Rawat Jalan"
      : `Rawat Inap Ruang ${activeCase.entitled_class || "Eksekutif"}`;

  return (
    <div className="mx-auto w-full max-w-[900px] space-y-[16px]">
      {/* Header Halaman */}
      <header className="space-y-[8px]">
        <div className="flex flex-wrap items-center gap-[8px]">
          {/* Pill Kasus Aktif (+ switcher jika > 1 kasus dari backend) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (cases.length > 1) {
                  setCaseMenuOpen((prev) => !prev);
                }
              }}
              className={`inline-flex items-center gap-[6px] rounded-full bg-[#0B3A5B] px-[10px] py-[4px] text-[10px] font-bold leading-none text-white ${
                cases.length > 1 ? "cursor-pointer hover:bg-[#154B6B]" : ""
              }`}
            >
              <BriefcaseMedical
                className="h-[11px] w-[11px] shrink-0 text-white"
                strokeWidth={2}
              />
              <span>
                Kasus: {activeCase.case_number} - {serviceTitle} -{" "}
                {activeCase.patient.full_name}
              </span>
              {cases.length > 1 && (
                <ChevronDown
                  className="h-[11px] w-[11px] shrink-0 opacity-80"
                  strokeWidth={2}
                />
              )}
            </button>

            {caseMenuOpen && cases.length > 1 && (
              <div className="absolute left-0 top-[calc(100%+6px)] z-30 min-w-[290px] rounded-[10px] border border-[#E3EAF5] bg-white p-[6px] shadow-[0_8px_24px_rgba(11,58,91,0.12)]">
                {cases.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedCaseId(item.id);
                      setCaseMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-[7px] px-[10px] py-[7px] text-left text-[10.5px] transition-colors cursor-pointer ${
                      item.id === activeCase.id
                        ? "bg-[#EAF0FB] font-bold text-[#0B3A5B]"
                        : "font-medium text-[#5B6B7B] hover:bg-[#F6F8FE] hover:text-[#0B3A5B]"
                    }`}
                  >
                    <span className="truncate">
                      {item.case_number} · {item.patient_name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className="inline-flex items-center gap-[5px] rounded-full bg-[#EAF0FB] px-[9px] py-[4px] text-[10px] font-bold leading-none text-[#0B3A5B]">
            <span
              className="h-[5px] w-[5px] rounded-full bg-[#0B3A5B]"
              aria-hidden="true"
            />
            KAPJ CoB Engine v2.4
          </span>
        </div>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h1 className="text-[19px] font-extrabold leading-[1.25] tracking-[-0.02em] text-[#0B3A5B]">
              Simulasi Pembagian Biaya (Split Bill Calculator)
            </h1>
            <p className="mt-[3px] max-w-[465px] text-[10.5px] leading-[1.45] text-[#5B6B7B]">
              Hitung dan simulasikan alokasi biaya antara BPJS Kesehatan,
              Asuransi Swasta, dan Pasien sesuai parameter skenario CoB/KAPJ
              secara presisi.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-[8px]">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-[6px] rounded-[7px] border border-[#DCE5F0] bg-white px-[12px] py-[7px] text-[11px] font-bold text-[#0B3A5B] shadow-[0_1px_2px_rgba(11,58,91,0.04)] transition-colors hover:bg-[#F6F8FE] cursor-pointer"
            >
              <FileDown className="h-[13px] w-[13px]" strokeWidth={2} />
              <span>Export Rekap Biaya (PDF)</span>
            </button>
            <button
              type="submit"
              form="split-bill-calculation-form"
              className="inline-flex items-center gap-[6px] rounded-[7px] bg-[#154B6B] px-[12px] py-[7px] text-[11px] font-bold text-white shadow-[0_1px_2px_rgba(11,58,91,0.08)] transition-colors hover:bg-[#0B3A5B] cursor-pointer"
            >
              <Save className="h-[13px] w-[13px]" strokeWidth={2} />
              <span>Simpan Simulasi</span>
            </button>
          </div>
        </div>
      </header>

      <SplitBillPanel
        key={activeCase.id}
        caseData={activeCase}
        onRefresh={refreshCase}
        isOfflinePreview={isOfflinePreview}
      />
    </div>
  );
}
