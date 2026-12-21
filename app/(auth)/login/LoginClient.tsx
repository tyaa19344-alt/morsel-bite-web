"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Store,
  User,
} from "lucide-react";
import { AuthVisualPanel } from "@/components/AuthVisualPanel";
import type { UserRole } from "@/lib/types";

const ROLE_TABS: {
  role: UserRole;
  label: string;
  placeholder: string;
  icon: typeof User;
}[] = [
  {
    role: "customer",
    label: "Customer",
    placeholder: "budi atau budi@mail.com",
    icon: User,
  },
  {
    role: "mitra",
    label: "Mitra (My Store)",
    placeholder: "crispyhouse atau crispyhouse@mail.com",
    icon: Store,
  },
  {
    role: "admin",
    label: "Admin",
    placeholder: "admin_mb atau ops@morselbite.id",
    icon: ShieldCheck,
  },
];

const QUICK_DEMO_BUTTONS: {
  username: string;
  label: string;
  sublabel: string;
  role: UserRole;
}[] = [
  {
    username: "budi",
    label: "Budi Santoso",
    sublabel: "Customer Aktif",
    role: "customer",
  },
  {
    username: "crispyhouse",
    label: "Crispy House",
    sublabel: "Mitra Approved",
    role: "mitra",
  },
  {
    username: "warungsehat",
    label: "Warung Sehat",
    sublabel: "Mitra Pending",
    role: "mitra",
  },
  {
    username: "admin_mb",
    label: "Admin Ops",
    sublabel: "Admin Portal",
    role: "admin",
  },
];

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialRoleParam = searchParams.get("role");
  const initialRole: UserRole =
    initialRoleParam === "mitra" || initialRoleParam === "admin"
      ? initialRoleParam
      : "customer";
  const nextPath = searchParams.get("next");

  const [role, setRole] = useState<UserRole>(initialRole);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [quickLoading, setQuickLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [suspendedReason, setSuspendedReason] = useState<string | null>(null);

  const activeTab =
    ROLE_TABS.find((t) => t.role === role) ?? ROLE_TABS[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuspendedReason(null);

    if (!agreed) {
      setError("Harap setujui Terms & Conditions dan Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          password,
          expectedRole: role,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
        suspended?: boolean;
        suspensionReason?: string;
      };

      if (!res.ok || !data.ok) {
        if (data.suspended) {
          setSuspendedReason(
            data.suspensionReason ?? "Akun Anda sedang ditangguhkan."
          );
        }
        setError(data.error ?? "Login gagal.");
        return;
      }

      window.dispatchEvent(new Event("mb-auth-changed"));
      const destination =
        nextPath && nextPath.startsWith("/") ? nextPath : data.redirectTo ?? "/";
      router.push(destination);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickDemo(username: string) {
    setError(null);
    setSuspendedReason(null);
    setQuickLoading(username);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal login demo.");
        return;
      }
      window.dispatchEvent(new Event("mb-auth-changed"));
      router.push(data.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("Koneksi server bermasalah.");
    } finally {
      setQuickLoading(null);
    }
  }

  function prefillSuspendedDemo() {
    setRole("customer");
    setIdentifier("rizky");
    setPassword("demo123");
    setError(null);
    setSuspendedReason(null);
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-cream-border bg-surface shadow-sm lg:grid-cols-2">
        <AuthVisualPanel
          badge={
            role === "mitra"
              ? "Mitra Restaurant Partner"
              : role === "admin"
                ? "Morsel Bite Operations"
                : "Malang Surplus Food Rescue"
          }
          headline={
            role === "mitra"
              ? "Turn Surplus into Impact."
              : role === "admin"
                ? "Operations & Quality Control."
                : "Eat Well. Give More."
          }
          subcopy={
            role === "mitra"
              ? "Kelola listing makanan surplus, konfirmasi reservasi pelanggan, dan pantau pendapatan bersih 90% secara real-time."
              : role === "admin"
                ? "Verifikasi restoran baru, moderasi listing surplus, dan bantu mediasi tiket pelanggan secara terpusat."
                : "Selamatkan makanan surplus berkualitas dari restoran lokal di Malang dengan diskon hingga 70%."
          }
        />

        {/* Right Sign In Form */}
        <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
          <div className="mx-auto w-full max-w-md">
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-forest sm:text-3xl">
              Welcome Back
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Masuk ke akun Morsel Bite Anda atau gunakan akun demo di bawah.
            </p>

            {/* Role selector tabs */}
            <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-2xl bg-cream p-1.5 border border-cream-border">
              {ROLE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = role === tab.role;
                return (
                  <button
                    key={tab.role}
                    type="button"
                    onClick={() => {
                      setRole(tab.role);
                      setError(null);
                      setSuspendedReason(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-forest text-cream shadow-sm"
                        : "text-ink-muted hover:text-forest"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Suspended Account Alert */}
            {suspendedReason && (
              <div className="mt-5 rounded-2xl border border-danger-ink/25 bg-danger-soft p-4 text-danger-ink">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider">
                      Akun Ditangguhkan (Suspended)
                    </p>
                    <p className="mt-1 text-xs leading-relaxed">
                      Alasan: <strong>{suspendedReason}</strong>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* General Error */}
            {error && !suspendedReason && (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-danger-ink/20 bg-danger-soft px-4 py-3 text-xs font-medium text-danger-ink">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-[11px] font-bold uppercase tracking-wider text-ink"
                >
                  Username atau Email
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={activeTab.placeholder}
                    className="w-full rounded-xl border border-cream-border bg-cream-elevated py-3 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-forest focus:bg-surface focus:outline-none focus:ring-2 focus:ring-forest/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-[11px] font-bold uppercase tracking-wider text-ink"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password (demo: demo123)"
                    className="w-full rounded-xl border border-cream-border bg-cream-elevated py-3 pl-10 pr-11 text-sm text-ink placeholder:text-ink-muted/70 focus:border-forest focus:bg-surface focus:outline-none focus:ring-2 focus:ring-forest/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-forest cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-ink-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="h-4 w-4 rounded border-cream-border accent-forest"
                />
                <span>
                  I agree to the{" "}
                  <Link
                    href="/guidelines"
                    className="font-semibold text-forest underline decoration-forest/40 underline-offset-2"
                  >
                    Terms &amp; Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/guidelines"
                    className="font-semibold text-forest underline decoration-forest/40 underline-offset-2"
                  >
                    Privacy Policy
                  </Link>
                </span>
              </label>

              <button
                type="submit"
                disabled={loading || quickLoading !== null}
                className="w-full rounded-xl bg-forest py-3.5 text-xs font-bold uppercase tracking-widest text-cream shadow-sm hover:bg-forest-hover disabled:opacity-60 transition cursor-pointer"
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
            </form>

            {/* Quick Demo Login Grid */}
            <div className="mt-7 rounded-2xl border border-cream-border bg-cream p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-forest">
                  Quick Demo Login (1 Klik)
                </span>
                <button
                  type="button"
                  onClick={prefillSuspendedDemo}
                  className="text-[11px] font-medium text-terracotta hover:underline cursor-pointer"
                >
                  Tes akun suspended (@rizky)
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {QUICK_DEMO_BUTTONS.map((item) => (
                  <button
                    key={item.username}
                    type="button"
                    disabled={loading || quickLoading !== null}
                    onClick={() => handleQuickDemo(item.username)}
                    className="flex flex-col items-start rounded-xl border border-cream-border bg-surface px-3 py-2 text-left hover:border-forest hover:bg-forest-soft/50 transition cursor-pointer"
                  >
                    <span className="text-xs font-bold text-ink">
                      {quickLoading === item.username
                        ? "Masuk..."
                        : item.label}
                    </span>
                    <span className="text-[11px] text-ink-muted">
                      @{item.username} · {item.sublabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-col items-center gap-2 text-xs text-ink-muted">
              <p>
                Don&apos;t have an account?{" "}
                <Link
                  href={role === "mitra" ? "/register?role=mitra" : "/register"}
                  className="font-semibold text-terracotta hover:underline"
                >
                  Sign up here
                </Link>
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 font-medium text-ink-muted hover:text-forest transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
