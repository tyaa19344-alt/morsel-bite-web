"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Award,
  Bike,
  Check,
  ChevronLeft,
  Clock,
  Compass,
  Flame,
  Heart,
  MoreHorizontal,
  Phone,
  Share2,
  ShoppingCart,
  Star,
} from "lucide-react";
import {
  FigmaCartItemCard,
  formatNumberId,
  type CartItemCardData,
} from "@/components/FigmaCartItemCard";
import { resolveMenuImage } from "@/lib/food-visuals";
import type { OrderType, PaymentMethod } from "@/lib/types";

interface CheckoutCartGroup {
  mitra_id: number;
  business_name: string;
  mitra_address: string | null;
  mitra_city: string | null;
  mitra_phone: string | null;
  open_time: string | null;
  close_time: string | null;
  free_delivery: boolean;
  avg_rating: number;
  review_count: number;
  originalSubtotal: number;
  subtotal: number;
  totalSavings: number;
  itemCount: number;
  items: CartItemCardData[];
}

const PAYMENT_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
  hint: string;
}> = [
  { value: "qris", label: "QRIS", hint: "Scan semua e-wallet & m-banking" },
  { value: "ewallet", label: "E-Wallet", hint: "GoPay, OVO, DANA, ShopeePay" },
  { value: "transfer", label: "Bank Transfer", hint: "BCA, BNI, BRI, Mandiri" },
  { value: "cash", label: "Cash / Tunai", hint: "Bayar langsung saat pickup/antar" },
];

function formatDotTime(t: string | null | undefined): string {
  if (!t) return "";
  return t.slice(0, 5).replace(":", ".");
}

function QrisMark() {
  return (
    <span className="inline-flex items-center font-heading text-base font-black tracking-tight text-ink select-none">
      <span className="border-l-2 border-t-2 border-ink pl-0.5 leading-none">
        Q
      </span>
      <span className="leading-none">RI</span>
      <span className="border-r-2 border-b-2 border-ink pr-0.5 leading-none">
        S
      </span>
    </span>
  );
}

export function CheckoutClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mitraParam = searchParams.get("mitraId");

  const [groups, setGroups] = useState<CheckoutCartGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Order configuration matching Figma Checkout Pickup & Checkout Delivery
  const [orderType, setOrderType] = useState<OrderType>("pickup");
  const [deliverySpeed, setDeliverySpeed] = useState<"flash" | "regular">(
    "flash"
  );
  const [deliveryAddress, setDeliveryAddress] = useState("Jl. Araya, Malang");
  const [addressDetail, setAddressDetail] = useState("");
  const [editingAddress, setEditingAddress] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("qris");
  const [showPaymentMenu, setShowPaymentMenu] = useState(false);

  const [likedBanner, setLikedBanner] = useState(false);
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        groups?: CheckoutCartGroup[];
      };
      if (data.ok) {
        setGroups(data.groups ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadCart();
    });
    return () => {
      active = false;
    };
  }, [loadCart]);

  const activeGroup = useMemo(() => {
    if (groups.length === 0) return null;
    if (mitraParam) {
      const parsed = Number(mitraParam);
      const found = groups.find((g) => g.mitra_id === parsed);
      if (found) return found;
    }
    return groups[0];
  }, [groups, mitraParam]);

  const heroImage = useMemo(() => {
    if (!activeGroup) return "/images/menu/hero-1.png";
    for (const item of activeGroup.items) {
      const resolved = resolveMenuImage(item.image_url);
      if (resolved) return resolved;
    }
    return "/images/menu/hero-1.png";
  }, [activeGroup]);

  const pickupWindowLabel = useMemo(() => {
    if (!activeGroup) return "18.00–21.00";
    const first = activeGroup.items[0];
    const start = formatDotTime(first?.pickup_start ?? activeGroup.open_time);
    const end = formatDotTime(first?.pickup_end ?? activeGroup.close_time);
    if (start && end) return `${start}–${end}`;
    return "18.00–21.00";
  }, [activeGroup]);

  const serviceFee = orderType === "delivery" ? 3500 : 0;
  const deliveryFee =
    orderType === "delivery" ? (deliverySpeed === "flash" ? 10000 : 0) : 0;
  const totalPayment = (activeGroup?.subtotal ?? 0) + serviceFee + deliveryFee;

  async function handleUpdateQty(cartItemId: number, nextQty: number) {
    setBusyId(cartItemId);
    setError(null);
    try {
      if (nextQty <= 0) {
        await fetch(`/api/cart/${cartItemId}`, { method: "DELETE" });
      } else {
        const res = await fetch(`/api/cart/${cartItemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: nextQty }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Gagal mengubah jumlah menu.");
          return;
        }
      }
      window.dispatchEvent(new Event("mb-cart-changed"));
      await loadCart();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(cartItemId: number) {
    setBusyId(cartItemId);
    try {
      await fetch(`/api/cart/${cartItemId}`, { method: "DELETE" });
      window.dispatchEvent(new Event("mb-cart-changed"));
      await loadCart();
    } finally {
      setBusyId(null);
    }
  }

  async function handleShare() {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Link checkout disalin ke clipboard.");
      }
    } catch {
      showToast("Bagikan link restoran ini kepada temanmu!");
    }
  }

  async function handlePayNow() {
    if (!activeGroup) return;
    setError(null);

    const fullDeliveryAddress = addressDetail.trim()
      ? `${deliveryAddress.trim()} (${addressDetail.trim()})`
      : deliveryAddress.trim();

    if (orderType === "delivery" && !fullDeliveryAddress) {
      setError("Alamat pengantaran wajib diisi untuk mode Delivery.");
      setEditingAddress(true);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mitraId: activeGroup.mitra_id,
          orderType,
          deliveryAddress:
            orderType === "delivery" ? fullDeliveryAddress : undefined,
          deliverySpeed,
          paymentMethod,
          customerNote: addressDetail.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        order?: { tracking_code: string };
        error?: string;
      };
      if (res.status === 401) {
        router.push("/login?next=/checkout");
        return;
      }
      if (!res.ok || !data.ok || !data.order) {
        setError(data.error ?? "Gagal menyelesaikan pembayaran.");
        return;
      }

      window.dispatchEvent(new Event("mb-cart-changed"));
      router.push(`/orders/${data.order.tracking_code}`);
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="h-60 w-full animate-pulse bg-neutral-200" />
        <div className="mx-auto max-w-6xl px-4 -mt-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="h-52 animate-pulse rounded-[26px] bg-neutral-100 lg:col-span-7" />
            <div className="h-52 animate-pulse rounded-[26px] bg-neutral-100 lg:col-span-5" />
          </div>
        </div>
      </div>
    );
  }

  if (!activeGroup) {
    return (
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center bg-white px-4 py-16 text-center">
        <ShoppingCart className="h-12 w-12 text-terracotta/50" />
        <h1 className="mt-4 font-heading text-2xl font-bold text-ink">
          Belum Ada Pesanan untuk Checkout
        </h1>
        <p className="mt-2 text-xs text-ink-muted">
          Tambahkan menu surplus dari restoran pilihan ke keranjang terlebih
          dahulu sebelum lanjut ke checkout.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/menu"
            className="rounded-full border-[1.5px] border-forest bg-white px-6 py-2.5 text-xs font-bold text-ink hover:bg-forest hover:text-cream transition"
          >
            Browse Menu
          </Link>
          <Link
            href="/cart"
            className="rounded-full border border-neutral-300 px-6 py-2.5 text-xs font-semibold text-ink-muted hover:text-ink transition"
          >
            Back to My Cart
          </Link>
        </div>
      </div>
    );
  }

  const mapsQuery = encodeURIComponent(
    `${activeGroup.business_name} ${activeGroup.mitra_address ?? ""} ${activeGroup.mitra_city ?? "Malang"}`
  );

  return (
    <div className="min-h-screen bg-white pb-20">
      {/* Floating Toast */}
      {toast && (
        <div className="fixed top-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-cream shadow-lg">
          {toast}
        </div>
      )}

      {/* 1. FULL-BLEED TOP HERO BANNER + FLOATING BACK / FAVORITE / SHARE BUTTONS */}
      <header className="relative h-56 sm:h-64 md:h-72 w-full overflow-hidden bg-neutral-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroImage}
          alt={activeGroup.business_name}
          className="h-full w-full object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-white/10 to-white/30" />

        {/* Top Floating Controls */}
        <div className="absolute inset-x-0 top-0 mx-auto flex max-w-6xl items-center justify-between px-4 pt-5 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => router.push("/cart")}
            aria-label="Kembali ke My Cart"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink shadow-md transition hover:scale-105 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5 stroke-[2.4]" />
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setLikedBanner((v) => !v);
                showToast(
                  !likedBanner
                    ? `${activeGroup.business_name} disimpan ke favorit.`
                    : "Dihapus dari favorit."
                );
              }}
              aria-label="Simpan restoran ke favorit"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/75 bg-black/25 text-white backdrop-blur-xs transition hover:bg-black/40 cursor-pointer"
            >
              <Heart
                className={`h-5 w-5 ${
                  likedBanner ? "fill-[#F7DE6F] text-[#F7DE6F]" : "text-white"
                }`}
              />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Bagikan halaman"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/75 bg-black/25 text-white backdrop-blur-xs transition hover:bg-black/40 cursor-pointer"
            >
              <Share2 className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. OVERLAPPING INFO CARDS ROW (EXACT FIGMA CHECKOUT PICKUP & DELIVERY) */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <section className="relative z-10 -mt-14 sm:-mt-16 grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
          {/* LEFT CARD: Store Name, Rating, Pickup Window, Delivery|Pickup Toggle, ETA */}
          <div className="flex flex-col justify-between rounded-[26px] border border-neutral-100 bg-white p-6 sm:p-7 shadow-[0_12px_32px_rgba(0,0,0,0.09)] lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-ink">
                  {activeGroup.business_name}
                  {activeGroup.mitra_city ? `, ${activeGroup.mitra_city}` : ""}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-medium text-ink">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-4 w-4 fill-[#D98245] text-[#D98245]" />
                    <strong>
                      {activeGroup.avg_rating.toFixed(1).replace(".", ",")}
                    </strong>
                    <span className="text-ink-muted">
                      (
                      {activeGroup.review_count > 0
                        ? `${activeGroup.review_count}+`
                        : "2rb+"}
                      )
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    <Award className="h-4 w-4 text-[#7B1E20]" />
                    Good service
                  </span>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7B1E20]">
                  <Clock className="h-4 w-4" />
                  Pickup Window
                </p>
                <p className="mt-0.5 font-heading text-xs sm:text-sm font-bold text-ink">
                  {pickupWindowLabel}
                </p>
              </div>
            </div>

            <hr className="my-5 border-neutral-200" />

            {/* Segmented Pill Toggle: Delivery | Pickup */}
            <div className="mx-auto w-full max-w-md rounded-full border border-neutral-100 bg-white p-1.5 shadow-[0_4px_18px_rgba(0,0,0,0.09)]">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setOrderType("delivery")}
                  className={`h-11 rounded-full font-heading text-sm sm:text-base font-bold transition cursor-pointer ${
                    orderType === "delivery"
                      ? "border-[1.5px] border-forest bg-white text-forest shadow-xs"
                      : "border-[1.5px] border-transparent text-forest/75 hover:text-forest"
                  }`}
                >
                  Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("pickup")}
                  className={`h-11 rounded-full font-heading text-sm sm:text-base font-bold transition cursor-pointer ${
                    orderType === "pickup"
                      ? "border-[1.5px] border-forest bg-white text-forest shadow-xs"
                      : "border-[1.5px] border-transparent text-forest/75 hover:text-forest"
                  }`}
                >
                  Pickup
                </button>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-ink">
              <Bike className="h-4 w-4 text-ink" />
              <span>
                {orderType === "delivery" && deliverySpeed === "flash"
                  ? "5–10 min (3.23km)"
                  : "10–20 min (3.23km)"}
              </span>
            </div>
          </div>

          {/* RIGHT CARD: Switches dynamically between Pickup Details vs Delivery Speed + Address */}
          <div className="lg:col-span-5 flex flex-col">
            {orderType === "pickup" ? (
              <div className="flex flex-1 flex-col justify-between gap-6 rounded-[26px] border border-neutral-100 bg-white p-6 sm:p-7 shadow-[0_12px_32px_rgba(0,0,0,0.09)]">
                <div>
                  <p className="text-[11px] font-medium text-ink-muted">
                    Pickup from
                  </p>
                  <h2 className="mt-1 font-heading text-xl font-extrabold text-ink">
                    {activeGroup.mitra_address ?? "Soekarno Hatta"}
                  </h2>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-4 py-1.5 text-xs font-bold text-ink transition hover:bg-forest-soft hover:text-forest"
                  >
                    <Compass className="h-3.5 w-3.5 text-forest" />
                    Directions
                  </a>
                </div>

                <div>
                  <p className="text-[11px] font-medium text-ink-muted">
                    Merchant details
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs sm:text-sm font-bold text-forest">
                    <li>Pickup Counter Available</li>
                    <li>Parking Available</li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setShowContactInfo((v) => !v)}
                        className="underline decoration-forest/40 underline-offset-4 hover:text-terracotta transition cursor-pointer"
                      >
                        Contact Merchant
                      </button>
                    </li>
                  </ul>

                  {showContactInfo && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl bg-forest-soft px-3.5 py-2 text-xs font-semibold text-forest">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {activeGroup.mitra_phone ?? "0821-1100-0001"} ·{" "}
                        {activeGroup.business_name}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-between gap-4">
                {/* Top Stacked Card: Flash vs Reguler Radio */}
                <div className="rounded-[24px] border border-neutral-100 bg-white p-5 shadow-[0_12px_30px_rgba(0,0,0,0.08)]">
                  <button
                    type="button"
                    onClick={() => setDeliverySpeed("flash")}
                    className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5">
                      <Flame className="mt-0.5 h-4 w-4 shrink-0 text-[#7B1E20]" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading text-sm font-bold text-ink">
                            Flash
                          </span>
                          <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                            5–10 min
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          Eat your food at its best condition
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-bold text-ink">10.000</span>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${
                          deliverySpeed === "flash"
                            ? "border-forest bg-forest text-white"
                            : "border-neutral-400 bg-white"
                        }`}
                      >
                        {deliverySpeed === "flash" && (
                          <Check className="h-3 w-3 stroke-[3]" />
                        )}
                      </span>
                    </div>
                  </button>

                  <hr className="my-3.5 border-neutral-200" />

                  <button
                    type="button"
                    onClick={() => setDeliverySpeed("regular")}
                    className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 pl-6">
                      <span className="font-heading text-sm font-bold text-ink">
                        Reguler
                      </span>
                      <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                        10–20 min
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-bold text-forest">
                        Free
                      </span>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${
                          deliverySpeed === "regular"
                            ? "border-forest bg-forest text-white"
                            : "border-neutral-400 bg-white"
                        }`}
                      >
                        {deliverySpeed === "regular" && (
                          <Check className="h-3 w-3 stroke-[3]" />
                        )}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Bottom Stacked Card: Address Card */}
                <div className="rounded-[24px] border border-neutral-100 bg-white p-5 shadow-[0_12px_30px_rgba(0,0,0,0.08)]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-medium text-ink-muted">
                        Address
                      </p>
                      <p className="mt-0.5 font-heading text-sm font-bold text-ink break-words">
                        {deliveryAddress || "Belum diisi"}
                      </p>
                      {addressDetail && (
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          Catatan: {addressDetail}
                        </p>
                      )}
                    </div>

                    <span className="max-w-[195px] rounded-xl border border-neutral-300 px-2.5 py-1 text-center text-[9.5px] leading-tight text-ink-muted">
                      Please check your address detail so the driver can found
                      your location accurately
                    </span>
                  </div>

                  {editingAddress ? (
                    <div className="mt-3.5 space-y-2 border-t border-neutral-100 pt-3">
                      <input
                        type="text"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Nama jalan & nomor rumah..."
                        className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-xs text-ink focus:border-forest focus:outline-none"
                      />
                      <input
                        type="text"
                        value={addressDetail}
                        onChange={(e) => setAddressDetail(e.target.value)}
                        placeholder="Patokan / detail alamat untuk driver (opsional)"
                        className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-xs text-ink focus:border-forest focus:outline-none"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingAddress(false)}
                          className="rounded-full bg-forest px-4 py-1 text-[11px] font-bold text-cream hover:bg-forest-hover transition cursor-pointer"
                        >
                          Save Address
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingAddress(true)}
                        className="rounded-full bg-neutral-100 px-3.5 py-1 text-[11px] font-medium text-ink-muted hover:bg-neutral-200 hover:text-ink transition cursor-pointer"
                      >
                        Fill address detail
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingAddress(true)}
                        className="rounded-full border border-neutral-400 bg-white px-3.5 py-1 text-[11px] font-semibold text-ink hover:border-forest hover:text-forest transition cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Error Alert */}
        {error && (
          <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-danger-ink/25 bg-danger-soft px-4 py-3 text-xs font-semibold text-danger-ink">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 3. BOTTOM TWO-COLUMN SECTION: MENU LIST & PAYMENT SUMMARY */}
        <section className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT: Menu Items */}
          <div className="lg:col-span-7">
            <h2 className="mb-4 flex items-center gap-2 font-heading text-lg font-extrabold text-ink">
              <span>Menu</span>
              <ShoppingCart className="h-4 w-4 stroke-[2.5]" />
            </h2>

            <div className="space-y-5">
              {activeGroup.items.map((item) => (
                <FigmaCartItemCard
                  key={item.cart_item_id}
                  item={item}
                  busy={busyId === item.cart_item_id}
                  onUpdateQty={handleUpdateQty}
                  onRemove={handleRemove}
                />
              ))}
            </div>
          </div>

          {/* RIGHT: Add More Food + Payment Breakdown Card + QRIS + Pay Button */}
          <div className="lg:col-span-5 space-y-5">
            {/* Add More Food Row */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-heading text-xs sm:text-sm font-bold text-ink">
                  Look for another choice from {activeGroup.business_name}..
                </p>
                <p className="text-[11px] text-ink-muted">
                  You can add another food!
                </p>
              </div>
              <Link
                href="/menu"
                className="shrink-0 rounded-full border border-neutral-400 bg-white px-3.5 py-1 text-[11px] font-semibold text-ink hover:border-forest hover:text-forest transition"
              >
                Add more food
              </Link>
            </div>

            {/* White Elevated Payment Breakdown Card */}
            <div className="rounded-[26px] border border-neutral-100 bg-white p-6 sm:p-7 shadow-[0_12px_32px_rgba(0,0,0,0.09)]">
              <dl className="space-y-3 text-sm sm:text-[15px]">
                <div className="flex items-center justify-between">
                  <dt className="font-semibold text-ink">Total Price</dt>
                  <dd className="font-semibold text-ink">
                    {formatNumberId(activeGroup.subtotal)}
                  </dd>
                </div>

                {orderType === "delivery" && (
                  <>
                    <div className="flex items-center justify-between">
                      <dt className="font-semibold text-ink">Service fee</dt>
                      <dd className="font-semibold text-ink">
                        {formatNumberId(serviceFee)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="font-semibold text-ink">Delivery Fee</dt>
                      <dd className="font-semibold text-ink">
                        {deliveryFee === 0
                          ? "Free"
                          : formatNumberId(deliveryFee)}
                      </dd>
                    </div>
                  </>
                )}
              </dl>

              <hr className="my-4 border-neutral-300" />

              <div className="flex items-center justify-between text-base sm:text-lg font-extrabold text-ink">
                <span>Total Payment</span>
                <span>{formatNumberId(totalPayment)}</span>
              </div>
            </div>

            {/* Payment Method Row + Switcher */}
            <div className="px-1">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs sm:text-sm font-medium text-ink">
                    Payment method
                  </span>
                  {paymentMethod === "qris" ? (
                    <QrisMark />
                  ) : (
                    <span className="rounded-md bg-neutral-100 px-2.5 py-0.5 font-heading text-xs font-extrabold uppercase text-forest">
                      {
                        PAYMENT_OPTIONS.find((p) => p.value === paymentMethod)
                          ?.label
                      }
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowPaymentMenu((v) => !v)}
                  aria-label="Ganti metode pembayaran"
                  title="Ganti metode pembayaran"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-200 text-ink transition hover:bg-neutral-300 cursor-pointer"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>

              {showPaymentMenu && (
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-neutral-200 bg-white p-3 shadow-md">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const active = paymentMethod === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(opt.value);
                          setShowPaymentMenu(false);
                        }}
                        className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                          active
                            ? "border-forest bg-forest-soft text-forest"
                            : "border-neutral-200 bg-white text-ink hover:border-forest/50"
                        }`}
                      >
                        <p className="font-heading text-xs font-bold">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-muted line-clamp-1">
                          {opt.hint}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Primary Action Button */}
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={handlePayNow}
                className="inline-flex h-11 w-full max-w-[260px] items-center justify-center rounded-full border-[1.5px] border-forest bg-white px-7 font-heading text-sm font-bold text-ink shadow-2xs transition hover:bg-forest hover:text-cream disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? "Processing..."
                  : orderType === "pickup"
                    ? "Pay and pickup now"
                    : "Pay and deliver now"}
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
