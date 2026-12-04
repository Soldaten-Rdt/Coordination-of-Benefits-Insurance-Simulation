import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock3, ExternalLink } from "lucide-react";
import type { ClaimStatus } from "@/types";
import { dateTime, rupiah, statusLabel } from "@/lib/format";

export function StatusBadge({ status }: { status: ClaimStatus }) {
  const colors: Record<string, string> = {
    SUBMITTED: "bg-[#DCE8F9] text-[#1F5F8B]",
    IN_REVIEW: "bg-[#FFE4C4] text-[#A8510B]",
    REVISION_REQUIRED: "bg-[#FCE4EA] text-[#D0214F]",
    APPROVED: "bg-[#D6F2E4] text-[#12805F]",
    REJECTED: "bg-[#FCE4EA] text-[#D0214F]",
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-bold leading-none ${
        colors[status] || "bg-[#EAF0FB] text-[#5B6B7B]"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function ClaimTable({
  claims,
  empty = "Belum ada klaim pada antrean ini.",
}: {
  claims: {
    subclaim_code: string;
    case_number: string;
    patient_name: string;
    hospital_name: string;
    status: ClaimStatus;
    requested_amount: number;
    sla_deadline?: string;
  }[];
  empty?: string;
}) {
  if (!claims.length) {
    return (
      <div className="px-6 py-12 text-center text-[12px] font-medium text-[#5B6B7B]">
        {empty}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead className="border-b border-[#E3EAF5] bg-[#F6F8FE] text-[10px] font-bold uppercase tracking-[0.04em] text-[#5B6B7B]">
          <tr>
            <th className="px-4 py-3">ID Subklaim</th>
            <th className="px-4 py-3">ID Kasus &amp; Pasien</th>
            <th className="px-4 py-3">Faskes / RS</th>
            <th className="px-4 py-3 text-right">Tarif INA-CBGs</th>
            <th className="px-4 py-3">SLA / Status</th>
            <th className="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EEF2F6]">
          {claims.map((claim) => (
            <tr
              key={claim.subclaim_code}
              className="transition-colors hover:bg-[#F8FAFE]"
            >
              <td className="whitespace-nowrap px-4 py-3.5">
                <Link
                  href={`/claims/${encodeURIComponent(claim.subclaim_code)}`}
                  className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#154B6B] hover:text-[#0B3A5B] hover:underline"
                >
                  <span>{claim.subclaim_code}</span>
                  <ExternalLink className="h-3 w-3 text-[#5B6B7B]" />
                </Link>
              </td>
              <td className="px-4 py-3.5">
                <span className="block text-[12px] font-bold text-[#0B3A5B]">
                  {claim.patient_name || "Pasien"}
                </span>
                <span className="mt-0.5 block text-[10.5px] text-[#5B6B7B]">
                  {claim.case_number}
                </span>
              </td>
              <td className="max-w-[200px] px-4 py-3.5">
                <span className="block truncate text-[11.5px] font-semibold text-[#0B3A5B]">
                  {claim.hospital_name}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-right text-[12.5px] font-extrabold tabular-nums text-[#0B3A5B]">
                {rupiah(claim.requested_amount)}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <span className="mb-1.5 flex items-center gap-1 text-[10.5px] text-[#5B6B7B]">
                  <Clock3 className="h-3 w-3" />
                  {dateTime(claim.sla_deadline)}
                </span>
                <StatusBadge status={claim.status} />
              </td>
              <td className="px-4 py-3.5 text-right">
                <Link
                  aria-label={`Buka klaim ${claim.subclaim_code}`}
                  className="inline-flex items-center gap-1 rounded-[7px] bg-[#EAF0FB] px-3 py-1.5 text-[11px] font-bold text-[#0B3A5B] transition-colors hover:bg-[#DCE8F9]"
                  href={`/claims/${encodeURIComponent(claim.subclaim_code)}`}
                >
                  Buka <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Panel({
  title,
  eyebrow,
  children,
  action,
}: {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[12px] border border-[#E3EAF5] bg-white shadow-[0_4px_18px_rgba(11,58,91,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3EAF5] px-[18px] py-[14px]">
        <div>
          {eyebrow && (
            <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#5B6B7B]">
              {eyebrow}
            </p>
          )}
          <h2 className="text-[14px] font-bold tracking-[-0.01em] text-[#0B3A5B]">
            {title}
          </h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
