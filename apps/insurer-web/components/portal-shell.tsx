"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Bell,
  Building2,
  ChevronDown,
  History,
  Inbox,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  UserRound,
  X,
} from "lucide-react";
import {
  ApiError,
  type ApiEnvelope,
  type DashboardSummary,
  type PayerUser,
} from "@/types";
import { api, clearToken, getToken } from "@/lib/api";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid, status: "" },
  {
    href: "/claims?status=SUBMITTED",
    label: "Klaim Masuk",
    icon: Inbox,
    status: "SUBMITTED",
  },
  {
    href: "/claims?status=IN_REVIEW",
    label: "Dalam Review",
    icon: UserCheck,
    status: "IN_REVIEW",
  },
  {
    href: "/claims?status=APPROVED",
    label: "Riwayat Keputusan",
    icon: History,
    status: "APPROVED",
  },
] as const;

export function PortalShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [user, setUser] = React.useState<PayerUser | null>({
    id: 1,
    email: "bambang.sudarsono@sehatsentosa.co.id",
    full_name: "Bambang Sudarsono, S.E., AAK",
    role_title: "Senior Claim Underwriter",
    role: "INSURER_REVIEWER",
    insurer_entity_name: "PT Asuransi Sehat Sentosa",
  });
  const [error, setError] = React.useState("");
  const [loggingOut, setLoggingOut] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [claimFilter, setClaimFilter] = React.useState("");
  const [pendingHref, setPendingHref] = React.useState<string | null>(null);
  const [counts, setCounts] = React.useState({ submitted: 12, inReview: 4 });

  React.useEffect(() => {
    setPendingHref(null);
    if (typeof window !== "undefined") {
      setClaimFilter(
        new URLSearchParams(window.location.search).get("status") || ""
      );
    }
  }, [pathname]);

  React.useEffect(() => {
    for (const item of NAV_ITEMS) {
      router.prefetch(item.href);
    }
  }, [router]);

  React.useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    Promise.allSettled([
      api.get<ApiEnvelope<PayerUser>>("/api/me"),
      api.get<ApiEnvelope<DashboardSummary>>("/api/dashboard/summary"),
    ]).then(([meRes, sumRes]) => {
      if (cancelled) return;
      if (meRes.status === "fulfilled" && meRes.value.data) {
        setUser(meRes.value.data);
      } else if (
        meRes.status === "rejected" &&
        meRes.reason instanceof ApiError &&
        meRes.reason.status === 401
      ) {
        clearToken();
        router.replace("/login");
      }

      if (sumRes.status === "fulfilled" && sumRes.value.data?.kpi) {
        const k = sumRes.value.data.kpi;
        setCounts({
          submitted: Number(k.pending_review ?? 0),
          inReview: Number(k.in_review ?? k.revision_required ?? 0),
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function logout() {
    setLoggingOut(true);
    setError("");
    try {
      await api.post("/api/auth/logout");
    } catch {
      // Tetap bersihkan sesi lokal jika endpoint logout belum aktif atau sedang offline.
    } finally {
      clearToken();
      setLoggingOut(false);
      router.replace("/login");
    }
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(
      search.trim()
        ? `/claims?q=${encodeURIComponent(search.trim())}`
        : "/claims"
    );
  }

  const name = user?.full_name || "Bambang Sudarsono, S.E., AAK";
  const roleTitle = user?.role_title || "Senior Claim Underwriter";
  const entityName =
    user?.insurer_entity_name || user?.organization || "PT Asuransi Sehat Sentosa";

  function renderSidebarContent(onNavigate?: () => void) {
    return (
      <div className="flex h-full flex-col bg-white text-[#0B3A5B]">
        {/* Header Brand */}
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex h-[54px] shrink-0 items-center gap-[10px] border-b border-[#E3EAF5] px-[16px]"
        >
          <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[8px] bg-[#0B3A5B] text-white">
            <ShieldCheck className="h-[17px] w-[17px]" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[13.5px] font-extrabold leading-[1.15] tracking-[-0.01em] text-[#0B3A5B]">
              KAPJ Flow
            </div>
            <div className="truncate text-[10px] font-medium leading-[1.2] text-[#5B6B7B]">
              Payer Adjudication
            </div>
          </div>
        </Link>

        {/* Konteks Entitas */}
        <div className="px-[12px] pt-[12px]">
          <div className="flex items-center justify-between gap-2 rounded-[10px] bg-[#EAF0FB] px-[12px] py-[9px]">
            <div className="min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-[0.06em] text-[#5B6B7B]">
                KONTEKS ENTITAS
              </div>
              <div className="mt-[2px] truncate text-[11.5px] font-bold text-[#0B3A5B]">
                {entityName}
              </div>
            </div>
            <ArrowLeftRight
              className="h-[13px] w-[13px] shrink-0 text-[#5B6B7B]"
              strokeWidth={1.9}
            />
          </div>
        </div>

        {/* Menu Navigasi */}
        <nav
          aria-label="Navigasi utama"
          className="mt-[12px] flex-1 space-y-[4px] overflow-y-auto px-[12px]"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const activeTarget = pendingHref ?? pathname;
            const isActive =
              item.label === "Dashboard"
                ? activeTarget === "/dashboard"
                : activeTarget.startsWith("/claims") &&
                  (claimFilter === item.status ||
                    (!claimFilter && item.status === "SUBMITTED"));
            const badgeVal =
              item.status === "SUBMITTED"
                ? counts.submitted
                : item.status === "IN_REVIEW"
                  ? counts.inReview
                  : undefined;

            return (
              <Link
                key={item.label}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  setPendingHref(item.href);
                  setClaimFilter(item.status);
                  onNavigate?.();
                }}
                className={`flex h-[34px] items-center gap-[9px] rounded-[7px] px-[10px] text-[11.5px] transition-colors ${
                  isActive
                    ? "bg-[#154B6B] font-bold text-white"
                    : "font-medium text-[#5B6B7B] hover:bg-[#EAF0FB]/70 hover:text-[#0B3A5B]"
                }`}
              >
                <Icon
                  className={`h-[15px] w-[15px] shrink-0 ${
                    isActive ? "text-white" : "text-[#5B6B7B]"
                  }`}
                  strokeWidth={1.85}
                />
                <span className="truncate">{item.label}</span>
                {badgeVal !== undefined && badgeVal > 0 && (
                  <span
                    className={`ml-auto flex h-[18px] min-w-[20px] items-center justify-center rounded-full px-[5px] text-[9.5px] font-bold leading-none ${
                      item.status === "SUBMITTED"
                        ? "bg-[#D0214F] text-white"
                        : isActive
                          ? "bg-white/20 text-white"
                          : "bg-[#DCE8F9] text-[#1F5F8B]"
                    }`}
                  >
                    {badgeVal}
                  </span>
                )}
              </Link>
            );
          })}

          <div
            className="flex h-[34px] items-center gap-[9px] rounded-[7px] px-[10px] text-[11.5px] font-medium text-[#5B6B7B]"
            title="Notifikasi aktif"
          >
            <Bell className="h-[15px] w-[15px] shrink-0 text-[#5B6B7B]" strokeWidth={1.85} />
            <span>Notifikasi</span>
            <span className="ml-auto h-[6px] w-[6px] rounded-full bg-[#D0214F]" />
          </div>
        </nav>

        {/* Footer Sidebar */}
        <div className="mt-auto px-[12px] pb-[12px] pt-[10px]">
          <div className="mb-[8px] px-[6px]">
            <span className="inline-flex items-center gap-[5px] rounded-full bg-[#FFE4C4] px-[9px] py-[3px] text-[10px] font-bold text-[#A8510B]">
              <span className="h-[5px] w-[5px] rounded-full bg-[#D9730D]" />
              Sandbox Aktif
            </span>
          </div>

          <div className="space-y-[2px]">
            <div className="flex h-[30px] items-center gap-[9px] rounded-[6px] px-[8px] text-[11.5px] font-medium text-[#5B6B7B]">
              <UserRound className="h-[14px] w-[14px] shrink-0" strokeWidth={1.8} />
              <span className="truncate">Profil Reviewer</span>
            </div>
            <div className="flex h-[30px] items-center gap-[9px] rounded-[6px] px-[8px] text-[11.5px] font-medium text-[#5B6B7B]">
              <Settings className="h-[14px] w-[14px] shrink-0" strokeWidth={1.8} />
              <span className="truncate">Pengaturan Akun</span>
            </div>
          </div>

          <div className="mt-[8px] border-t border-[#E3EAF5] pt-[8px]">
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="flex h-[32px] w-full items-center gap-[9px] rounded-[6px] px-[8px] text-[11.5px] font-bold text-[#D0214F] transition-colors hover:bg-[#FCE4EA]/60 disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="h-[14px] w-[14px] shrink-0" strokeWidth={2} />
              <span>{loggingOut ? "Keluar..." : "Keluar Sistem"}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F8FE] text-[#0B3A5B]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[212px] lg:border-r lg:border-[#E3EAF5] lg:bg-white">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B3A5B]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[240px] max-w-[82vw] flex-col bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-3 z-20 rounded-md p-1 text-[#5B6B7B] hover:bg-[#EAF0FB] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-[212px]">
        <header className="sticky top-0 z-20 flex h-[54px] shrink-0 items-center justify-between gap-3 border-b border-[#E3EAF5] bg-white px-[18px] sm:px-[22px]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka navigasi"
              className="flex h-[32px] w-[32px] items-center justify-center rounded-[8px] border border-[#E3EAF5] text-[#0B3A5B] hover:bg-[#EAF0FB] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="inline-flex items-center gap-[6px] rounded-[8px] bg-[#EAF0FB] px-[10px] py-[6px] text-[11px] font-bold text-[#0B3A5B]">
              <Building2 className="h-[13px] w-[13px] text-[#154B6B]" strokeWidth={2} />
              <span className="max-w-[180px] truncate">{entityName}</span>
              <ChevronDown className="h-[12px] w-[12px] text-[#5B6B7B]" strokeWidth={2} />
            </div>
          </div>

          <form
            onSubmit={submitSearch}
            className="hidden flex-1 justify-center px-2 md:flex"
          >
            <div className="relative w-full max-w-[380px]">
              <Search
                className="pointer-events-none absolute left-[11px] top-1/2 h-[13.5px] w-[13.5px] -translate-y-1/2 text-[#5B6B7B]"
                strokeWidth={1.9}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari ID Subklaim, ID Kasus, atau Pasien..."
                className="h-[34px] w-full rounded-[8px] bg-[#EAF0FB]/80 pl-[32px] pr-[12px] text-[11.5px] font-medium text-[#0B3A5B] placeholder:text-[#5B6B7B] outline-none focus:ring-1 focus:ring-[#154B6B]/40"
              />
            </div>
          </form>

          <div className="flex shrink-0 items-center gap-[12px]">
            <span className="hidden items-center gap-[6px] rounded-full bg-[#EAF0FB] px-[10px] py-[5px] text-[10.5px] font-bold leading-none text-[#0B3A5B] xl:inline-flex">
              <span
                className="h-[5.5px] w-[5.5px] rounded-full bg-[#D0214F]"
                aria-hidden="true"
              />
              Simulasi Reviewer Aktif
            </span>

            <div className="hidden text-right sm:block">
              <div className="text-[11.5px] font-bold leading-[1.2] text-[#0B3A5B]">
                {name}
              </div>
              <div className="text-[10px] font-medium leading-[1.2] text-[#5B6B7B]">
                {roleTitle}
              </div>
            </div>

            <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-[#0B3A5B] text-white">
              <UserRound className="h-[16px] w-[16px]" strokeWidth={2} />
            </span>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mx-[18px] mt-3 rounded-[10px] border border-[#F5C2C7] bg-[#FCE4EA] px-3.5 py-2.5 text-[11.5px] font-semibold text-[#D0214F] sm:mx-[24px]"
          >
            {error}
          </div>
        )}

        <main className="flex-1 px-[18px] py-[20px] sm:px-[24px]">
          <div className="mx-auto w-full max-w-[1140px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
