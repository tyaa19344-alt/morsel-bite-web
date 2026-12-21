"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Database,
  LogOut,
  ShieldCheck,
  Store,
  User,
  Users,
} from "lucide-react";
import type { SessionUser, UserRole, VerificationStatus } from "@/lib/types";

interface DemoAccount {
  user_id: number;
  role: UserRole;
  username: string;
  full_name: string | null;
  email: string;
  status: string;
  business_name: string | null;
  verification_status: VerificationStatus | null;
}

const ROLE_META: Record<
  UserRole,
  { label: string; badgeClass: string; icon: typeof User }
> = {
  customer: {
    label: "Customer",
    badgeClass: "bg-terracotta-soft text-terracotta",
    icon: User,
  },
  mitra: {
    label: "Mitra",
    badgeClass: "bg-forest-soft text-forest",
    icon: Store,
  },
  admin: {
    label: "Admin",
    badgeClass: "bg-forest text-cream",
    icon: ShieldCheck,
  },
};

export function DemoAccountSwitcher() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);
  const [switching, setSwitching] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    try {
      const [meRes, demoRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/auth/demo-switch", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const meJson = (await meRes.json()) as { user: SessionUser | null };
        setCurrentUser(meJson.user ?? null);
      }
      if (demoRes.ok) {
        const demoJson = (await demoRes.json()) as { accounts: DemoAccount[] };
        setAccounts(demoJson.accounts ?? []);
      }
    } catch {
      // ignore transient dev load errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadState();
    });
    const onAuthChanged = () => {
      void loadState();
    };
    window.addEventListener("mb-auth-changed", onAuthChanged);
    return () => {
      active = false;
      window.removeEventListener("mb-auth-changed", onAuthChanged);
    };
  }, [loadState]);

  async function handleSwitch(username: string) {
    setSwitching(username);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        user?: SessionUser;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal berpindah akun.");
        return;
      }

      setCurrentUser(data.user ?? null);
      setOpen(false);
      window.dispatchEvent(new Event("mb-auth-changed"));
      router.push(data.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("Koneksi ke server gagal.");
    } finally {
      setSwitching(null);
    }
  }

  async function handleLogout() {
    setSwitching("logout");
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setCurrentUser(null);
      setOpen(false);
      window.dispatchEvent(new Event("mb-auth-changed"));
      router.push("/login");
      router.refresh();
    } finally {
      setSwitching(null);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
      {open && (
        <div className="mb-2.5 w-80 rounded-2xl border border-cream-border bg-surface shadow-xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-cream-border bg-cream px-4 py-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-forest" />
              <span className="font-heading text-xs font-bold uppercase tracking-wider text-forest">
                Quick Demo Switcher
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2 py-0.5 text-[10px] font-semibold text-forest">
              <Database className="h-3 w-3" />
              morsel_bitedb
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto p-2 space-y-1">
            {accounts.map((acc) => {
              const meta = ROLE_META[acc.role];
              const Icon = meta.icon;
              const isCurrent = currentUser?.user_id === acc.user_id;
              const isLoading = switching === acc.username;

              return (
                <button
                  key={acc.user_id}
                  type="button"
                  disabled={switching !== null}
                  onClick={() => handleSwitch(acc.username)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                    isCurrent
                      ? "bg-forest-soft ring-1 ring-forest/30"
                      : "hover:bg-cream"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.badgeClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">
                        {acc.business_name ?? acc.full_name ?? acc.username}
                      </p>
                      <p className="truncate text-[11px] text-ink-muted">
                        @{acc.username} · {meta.label}
                        {acc.verification_status === "pending"
                          ? " (Pending)"
                          : ""}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-forest">
                    {isLoading
                      ? "..."
                      : isCurrent
                        ? "Aktif"
                        : "Masuk"}
                  </span>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mx-3 mb-2 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger-ink">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-cream-border bg-cream-elevated px-3 py-2.5">
            <span className="text-[11px] text-ink-muted">
              Password manual: <code className="font-mono font-semibold text-ink">demo123</code>
            </span>
            {currentUser && (
              <button
                type="button"
                onClick={handleLogout}
                disabled={switching !== null}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-danger-ink hover:bg-danger-soft/70 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2.5 rounded-full border border-forest/20 bg-forest px-4 py-2.5 text-xs font-semibold text-cream shadow-lg hover:bg-forest-hover transition cursor-pointer"
      >
        <span className="h-2 w-2 rounded-full bg-sage animate-pulse" />
        <span>
          {currentUser
            ? `${currentUser.username} (${currentUser.role})`
            : "Demo Account Switcher"}
        </span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 opacity-80" />
        ) : (
          <ChevronUp className="h-3.5 w-3.5 opacity-80" />
        )}
      </button>
    </div>
  );
}
