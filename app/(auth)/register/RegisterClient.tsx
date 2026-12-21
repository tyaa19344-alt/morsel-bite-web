"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Mail,
  MapPin,
  Phone,
  Store,
  User,
} from "lucide-react";
import { AuthVisualPanel } from "@/components/AuthVisualPanel";

export function RegisterClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "mitra" ? "mitra" : "customer";

  const [role, setRole] = useState<"customer" | "mitra">(initialRole);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Mitra fields
  const [businessName, setBusinessName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Malang");
  const [openTime, setOpenTime] = useState("09:00");
  const [closeTime, setCloseTime] = useState("21:00");
  const [freeDelivery, setFreeDelivery] = useState(false);
  const [nibDoc, setNibDoc] = useState("");
  const [ktpDoc, setKtpDoc] = useState("");

  const [agreed, setAgreed] = useState(true);
  const [newsletter, setNewsletter] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMinLength = password.length >= 8;
  const hasLettersAndNumbers = /[A-Za-z]/.test(password) && /\d/.test(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!agreed) {
      setError("Harap setujui Terms & Conditions dan Privacy Policy.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }

    if (!hasMinLength) {
      setError("Password minimal 8 karakter.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          username,
          full_name: fullName,
          email,
          phone_number: phoneNumber,
          password,
          ...(role === "mitra"
            ? {
                business_name: businessName,
                address,
                city,
                open_time: openTime,
                close_time: closeTime,
                free_delivery: freeDelivery,
                nib_doc: nibDoc,
                ktp_doc: ktpDoc,
              }
            : {}),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Pendaftaran gagal.");
        return;
      }

      window.dispatchEvent(new Event("mb-auth-changed"));
      router.push(data.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-cream-border bg-surface shadow-sm lg:grid-cols-2">
        <AuthVisualPanel
          badge={
            role === "mitra"
              ? "Partner Onboarding · Verifikasi Admin"
              : "Join 15K+ Food Rescuers"
          }
          headline={
            role === "mitra"
              ? "Daftar Restoran Mitra."
              : "JOIN MORSEL BITE!"
          }
          subcopy={
            role === "mitra"
              ? "Daftarkan bisnis F&B Anda, unggah dokumen NIB & KTP, dan jangkau ribuan pelanggan lokal sebelum jam tutup."
              : "Buat akun gratis untuk memesan makanan surplus berkualitas dengan harga hemat hingga 70%."
          }
        />

        <div className="px-6 py-10 sm:px-12">
          <div className="mx-auto w-full max-w-md">
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-forest sm:text-3xl">
              JOIN MORSEL BITE!
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              {role === "mitra"
                ? "Buat akun bisnis restoran untuk menyelamatkan makanan surplus & tambah pendapatan."
                : "Buat akun pelanggan untuk mulai berburu makanan surplus di Malang."}
            </p>

            {/* Account Type Toggle */}
            <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl border border-cream-border bg-cream p-1.5">
              <button
                type="button"
                onClick={() => {
                  setRole("customer");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer ${
                  role === "customer"
                    ? "bg-forest text-cream shadow-sm"
                    : "text-ink-muted hover:text-forest"
                }`}
              >
                <User className="h-4 w-4" />
                Customer
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole("mitra");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer ${
                  role === "mitra"
                    ? "bg-forest text-cream shadow-sm"
                    : "text-ink-muted hover:text-forest"
                }`}
              >
                <Store className="h-4 w-4" />
                Mitra Restoran
              </button>
            </div>

            {error && (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-danger-ink/20 bg-danger-soft px-4 py-3 text-xs font-medium text-danger-ink">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink">
                    Username *
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="username_anda"
                      className="w-full rounded-xl border border-cream-border bg-cream-elevated py-2.5 pl-9 pr-3 text-sm text-ink focus:border-forest focus:bg-surface focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="mt-1.5 w-full rounded-xl border border-cream-border bg-cream-elevated px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink">
                    Email *
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@mail.com"
                      className="w-full rounded-xl border border-cream-border bg-cream-elevated py-2.5 pl-9 pr-3 text-sm text-ink focus:border-forest focus:bg-surface focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink">
                    Phone Number
                  </label>
                  <div className="relative mt-1.5">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+62 8xx xxxx xxxx"
                      className="w-full rounded-xl border border-cream-border bg-cream-elevated py-2.5 pl-9 pr-3 text-sm text-ink focus:border-forest focus:bg-surface focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Mitra Business Info */}
              {role === "mitra" && (
                <div className="space-y-3.5 rounded-2xl border border-forest/20 bg-forest-soft/50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-forest">
                    Informasi Restoran (Antrean Verifikasi Admin)
                  </p>

                  <div>
                    <label className="block text-[11px] font-semibold text-ink">
                      Nama Restoran / Bisnis *
                    </label>
                    <div className="relative mt-1">
                      <Store className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                      <input
                        type="text"
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Contoh: Bakery Hangat Malang"
                        className="w-full rounded-xl border border-cream-border bg-surface py-2.5 pl-9 pr-3 text-sm text-ink focus:border-forest focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-ink">
                        Alamat Restoran
                      </label>
                      <div className="relative mt-1">
                        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Jl. Soekarno Hatta No. 12"
                          className="w-full rounded-xl border border-cream-border bg-surface py-2.5 pl-9 pr-3 text-sm text-ink focus:border-forest focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-ink">
                        Kota
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-cream-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-ink">
                        Jam Buka
                      </label>
                      <div className="relative mt-1">
                        <Clock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                        <input
                          type="time"
                          value={openTime}
                          onChange={(e) => setOpenTime(e.target.value)}
                          className="w-full rounded-xl border border-cream-border bg-surface py-2 pl-9 pr-3 text-sm text-ink focus:border-forest focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-ink">
                        Jam Tutup
                      </label>
                      <div className="relative mt-1">
                        <Clock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                        <input
                          type="time"
                          value={closeTime}
                          onChange={(e) => setCloseTime(e.target.value)}
                          className="w-full rounded-xl border border-cream-border bg-surface py-2 pl-9 pr-3 text-sm text-ink focus:border-forest focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-ink">
                        Nama File NIB
                      </label>
                      <div className="relative mt-1">
                        <FileText className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                        <input
                          type="text"
                          value={nibDoc}
                          onChange={(e) => setNibDoc(e.target.value)}
                          placeholder="NIB_Restoran.pdf"
                          className="w-full rounded-xl border border-cream-border bg-surface py-2 pl-9 pr-3 text-xs text-ink focus:border-forest focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-ink">
                        Nama File KTP Owner
                      </label>
                      <div className="relative mt-1">
                        <FileText className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                        <input
                          type="text"
                          value={ktpDoc}
                          onChange={(e) => setKtpDoc(e.target.value)}
                          placeholder="KTP_Owner.pdf"
                          className="w-full rounded-xl border border-cream-border bg-surface py-2 pl-9 pr-3 text-xs text-ink focus:border-forest focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={freeDelivery}
                      onChange={(e) => setFreeDelivery(e.target.checked)}
                      className="h-4 w-4 rounded border-cream-border accent-forest"
                    />
                    <span>Tawarkan Gratis Ongkir (Free Delivery)</span>
                  </label>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-ink">
                  Password *
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl border border-cream-border bg-cream-elevated py-2.5 pl-9 pr-3 text-sm text-ink focus:border-forest focus:bg-surface focus:outline-none"
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 ${
                      hasMinLength ? "text-forest font-semibold" : "text-ink-muted"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    At least 8 characters
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      hasLettersAndNumbers
                        ? "text-forest font-semibold"
                        : "text-ink-muted"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mix of letters and numbers
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-ink">
                  Confirm Password *
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password..."
                    className="w-full rounded-xl border border-cream-border bg-cream-elevated py-2.5 pl-9 pr-3 text-sm text-ink focus:border-forest focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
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
                      className="font-semibold text-forest underline"
                    >
                      Terms &amp; Conditions
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/guidelines"
                      className="font-semibold text-forest underline"
                    >
                      Privacy Policy
                    </Link>
                  </span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-ink-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newsletter}
                    onChange={(e) => setNewsletter(e.target.checked)}
                    className="h-4 w-4 rounded border-cream-border accent-forest"
                  />
                  <span>
                    Subscribe to our newsletter for exclusive offers and updates
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-forest py-3.5 text-xs font-bold uppercase tracking-widest text-cream shadow-sm hover:bg-forest-hover disabled:opacity-60 transition cursor-pointer"
              >
                {loading
                  ? "Creating Account..."
                  : role === "mitra"
                    ? "Submit Mitra Registration"
                    : "Create Account"}
              </button>
            </form>

            <div className="mt-6 flex flex-col items-center gap-2 text-xs text-ink-muted">
              <p>
                Already have an account?{" "}
                <Link
                  href={role === "mitra" ? "/login?role=mitra" : "/login"}
                  className="font-semibold text-terracotta hover:underline"
                >
                  Sign in here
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
