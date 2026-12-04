"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import { ClaimTable, Panel } from "@/components/ui";
import type { ApiList, ClaimRow } from "@/types";

const filters = [
  { value: "ALL", label: "Semua" },
  { value: "SUBMITTED", label: "Klaim Masuk" },
  { value: "IN_REVIEW", label: "Dalam Review" },
  { value: "REVISION_REQUIRED", label: "Perlu Revisi" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "REJECTED", label: "Ditolak" },
];

const categories = [
  { value: "ALL", label: "Semua kategori" },
  { value: "SLA_URGENT", label: "SLA mendesak (<24 jam)" },
  { value: "EXECUTIVE_INPATIENT", label: "Rawat inap eksekutif" },
];

export default function ClaimsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[12px] border border-[#E3EAF5] bg-white p-10 text-center text-[12px] text-[#5B6B7B]">
          Menyiapkan antrean klaim…
        </div>
      }
    >
      <ClaimsQueue />
    </Suspense>
  );
}

function ClaimsQueue() {
  const searchParams = useSearchParams();
  const [claims, setClaims] = React.useState<ClaimRow[]>([]);
  const [filter, setFilter] = React.useState(
    searchParams.get("status") || "ALL"
  );
  const [category, setCategory] = React.useState(
    searchParams.get("filter") || "ALL"
  );
  const [queryInput, setQueryInput] = React.useState(
    searchParams.get("q") || ""
  );
  const [query, setQuery] = React.useState(searchParams.get("q") || "");
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const limit = 10;

  React.useEffect(() => {
    setFilter(searchParams.get("status") || "ALL");
    setCategory(searchParams.get("filter") || "ALL");
    const queryParam = searchParams.get("q") || "";
    setQuery(queryParam);
    setQueryInput(queryParam);
    setPage(1);
  }, [searchParams]);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (filter !== "ALL") params.set("status", filter);
    if (category !== "ALL") params.set("filter", category);
    if (query) params.set("q", query);
    api
      .get<ApiList<ClaimRow>>(`/api/claims?${params.toString()}`)
      .then((response) => {
        if (active) {
          setClaims(response.data);
          setTotal(response.meta.total);
        }
      })
      .catch((cause: unknown) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Antrean klaim gagal dimuat."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, filter, page, query]);

  function search(event: React.FormEvent) {
    event.preventDefault();
    setPage(1);
    setQuery(queryInput.trim());
  }
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="w-full space-y-[16px]">
      <div>
        <nav className="flex items-center gap-[6px] text-[11px] font-medium text-[#5B6B7B]">
          <span>Payer Workspace</span>
          <span>&rsaquo;</span>
          <span className="font-semibold text-[#1F5F8B]">BPJS Kesehatan</span>
          <span>&rsaquo;</span>
          <span className="font-bold text-[#0B3A5B]">Klaim Masuk</span>
        </nav>
        <h1 className="mt-[4px] text-[24px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[#0B3A5B]">
          Antrean Klaim BPJS
        </h1>
        <p className="mt-[4px] text-[12px] text-[#5B6B7B]">
          Cari dan tinjau pengajuan subklaim JKN dari fasilitas kesehatan mitra.
        </p>
      </div>

      <Panel
        title="Daftar Pengajuan Subklaim JKN"
        eyebrow={`${total.toLocaleString("id-ID")} pengajuan`}
        action={<SlidersHorizontal className="h-4 w-4 text-[#5B6B7B]" />}
      >
        <div className="flex flex-col gap-3 border-b border-[#E3EAF5] p-4 xl:flex-row xl:items-center">
          <form onSubmit={search} className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B7B]" />
            <input
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              placeholder="Cari ID subklaim, pasien, kasus, faskes…"
              className="h-[36px] w-full rounded-[8px] border border-[#E3EAF5] bg-[#F6F8FE] pl-9 pr-3 text-[11.5px] font-medium text-[#0B3A5B] placeholder:text-[#5B6B7B] outline-none focus:border-[#154B6B]"
            />
            <button className="sr-only">Cari klaim</button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {filters.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setFilter(option.value);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  filter === option.value
                    ? "bg-[#154B6B] text-white"
                    : "bg-[#EAF0FB] text-[#0B3A5B] hover:bg-[#DCE8F9]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter kategori"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            className="h-[36px] rounded-[8px] border border-[#E3EAF5] bg-[#F6F8FE] px-3 text-[11.5px] font-semibold text-[#0B3A5B] outline-none focus:border-[#154B6B]"
          >
            {categories.map((option) => (
              <option value={option.value} key={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div
            role="alert"
            className="m-4 rounded-[10px] bg-[#FCE4EA] px-3.5 py-2.5 text-[11.5px] font-semibold text-[#D0214F]"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="px-6 py-12 text-center text-[12px] font-medium text-[#5B6B7B]">
            Memuat antrean dari backend…
          </div>
        ) : (
          <ClaimTable
            claims={claims}
            empty="Tidak ada klaim yang sesuai filter."
          />
        )}

        <div className="flex flex-col gap-2 border-t border-[#E3EAF5] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[11.5px] text-[#5B6B7B]">
            Halaman {page} dari {totalPages} · {total.toLocaleString("id-ID")}{" "}
            klaim
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded-[7px] border border-[#E3EAF5] bg-white px-3 py-1.5 text-[11px] font-bold text-[#0B3A5B] hover:bg-[#F6F8FE] disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((value) => Math.min(totalPages, value + 1))
              }
              className="rounded-[7px] border border-[#E3EAF5] bg-white px-3 py-1.5 text-[11px] font-bold text-[#0B3A5B] hover:bg-[#F6F8FE] disabled:opacity-40 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
