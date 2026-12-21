"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Moon,
  Percent,
  Search,
  ShoppingCart,
  Star,
  Store,
  Truck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import {
  FigmaMenuCard,
  formatShortPriceK,
  type FigmaMenuItem,
} from "@/components/FigmaMenuCard";
import { formatRupiah, formatTimeRange } from "@/lib/format";

interface CategoryItem {
  category_id: number;
  category_name: string;
  item_count: number;
  avg_discount: number;
}

interface PartnerStore {
  mitra_id: number;
  business_name: string;
  city: string | null;
  free_delivery: boolean;
  active_items: number;
}

interface ItemDetailModalData {
  item: FigmaMenuItem & { open_time?: string; close_time?: string };
  reviews: Array<{
    review_id: number;
    rating: number;
    comment: string | null;
    created_at: string;
    username: string;
    full_name: string | null;
  }>;
}

interface PartnerLogo {
  id: string;
  name: string;
  src: string;
  category: string;
}

const HERO_SLIDES = [
  {
    src: "/images/menu/hero-1.png",
    alt: "The Crispy House — Crispy every bite",
  },
  {
    src: "/images/menu/hero-2.png",
    alt: "Weekend Lebih Seru dengan L1mo Pizza — Pizza Hut",
  },
  {
    src: "/images/menu/hero-3.png",
    alt: "Diskon Hingga 50% Hemat Hingga 50K",
  },
] as const;

const CAROUSEL_TRACK_SLIDES = [...HERO_SLIDES, HERO_SLIDES[0]] as const;

const PARTNER_LOGOS: PartnerLogo[] = [
  {
    id: "hokben",
    name: "HokBen",
    src: "/images/partners/partner-1.png",
    category: "Main Course",
  },
  {
    id: "burger-king",
    name: "Burger King",
    src: "/images/partners/partner-2.png",
    category: "Fast Food",
  },
  {
    id: "pizza-hut",
    name: "Pizza Hut",
    src: "/images/partners/partner-3.png",
    category: "Fast Food",
  },
  {
    id: "mcdonalds",
    name: "McDonald's",
    src: "/images/partners/partner-4.png",
    category: "Fast Food",
  },
  {
    id: "kfc",
    name: "KFC",
    src: "/images/partners/partner-5.png",
    category: "Fast Food",
  },
  {
    id: "churchs-chicken",
    name: "Church's Chicken",
    src: "/images/partners/partner-6.png",
    category: "Snacks",
  },
  {
    id: "krispy-kreme",
    name: "Krispy Kreme",
    src: "/images/partners/partner-7.png",
    category: "Dessert",
  },
  {
    id: "jco",
    name: "J.CO Donuts",
    src: "/images/partners/partner-8.png",
    category: "Dessert",
  },
  {
    id: "dominos",
    name: "Domino's",
    src: "/images/partners/partner-9.png",
    category: "Fast Food",
  },
];

export function MenuClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [stores, setStores] = useState<PartnerStore[]>([]);
  const [allItems, setAllItems] = useState<FigmaMenuItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<FigmaMenuItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());

  // Filter states matching Figma 729:1426
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") ?? "all"
  );
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [selectedMitraId, setSelectedMitraId] = useState<number | null>(null);
  const [freeDelivery, setFreeDelivery] = useState(
    searchParams.get("freeDelivery") === "true"
  );
  const [closingSoon, setClosingSoon] = useState(
    searchParams.get("closingSoon") === "true"
  );
  const [highDiscount, setHighDiscount] = useState(false);
  const [sort, setSort] = useState<"discount" | "nearest" | "price_asc" | "rating">(
    "discount"
  );

  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [detailData, setDetailData] = useState<ItemDetailModalData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Auto-sliding hero carousel state (4000ms interval, pause on hover, seamless loop)
  const [trackIndex, setTrackIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isHeroHovered, setIsHeroHovered] = useState(false);
  const activeSlide = trackIndex % HERO_SLIDES.length;

  useEffect(() => {
    if (isHeroHovered) return;
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setTrackIndex((prev) => (prev >= HERO_SLIDES.length ? 1 : prev + 1));
    }, 4000);
    return () => clearInterval(timer);
  }, [isHeroHovered]);

  useEffect(() => {
    if (trackIndex !== HERO_SLIDES.length) return;
    const resetTimer = setTimeout(() => {
      setIsTransitioning(false);
      setTrackIndex(0);
    }, 720);
    return () => clearTimeout(resetTimer);
  }, [trackIndex]);

  useEffect(() => {
    if (isTransitioning) return;
    let frame2 = 0;
    const frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        setIsTransitioning(true);
      });
    });
    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
    };
  }, [isTransitioning]);

  function goToSlide(index: number) {
    setIsTransitioning(true);
    setTrackIndex(index);
  }

  const hasActiveFilter = Boolean(
    q.trim() ||
      selectedCategory !== "all" ||
      selectedMitraId !== null ||
      freeDelivery ||
      closingSoon ||
      highDiscount ||
      sort === "nearest"
  );

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  }, []);

  // Load initial discovery data (categories, stores, favorites, full catalog)
  useEffect(() => {
    Promise.all([
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/stores").then((r) => r.json()),
      fetch("/api/favorites").then((r) => r.json()),
      fetch("/api/menu?sort=discount").then((r) => r.json()),
    ])
      .then(([catJson, storeJson, favJson, menuJson]) => {
        if (catJson.ok) setCategories(catJson.categories ?? []);
        if (storeJson.ok) setStores(storeJson.stores ?? []);
        if (favJson.ok) setFavoriteIds(new Set(favJson.itemIds ?? []));
        if (menuJson.ok) setAllItems(menuJson.items ?? []);
      })
      .catch(() => {});
  }, []);

  // Load filtered catalog whenever filters change
  const loadFiltered = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== "all") params.set("category", selectedCategory);
      if (selectedMitraId !== null) params.set("mitraId", String(selectedMitraId));
      if (q.trim()) params.set("q", q.trim());
      if (freeDelivery) params.set("freeDelivery", "true");
      if (closingSoon) params.set("closingSoon", "true");
      if (highDiscount) params.set("minDiscount", "40");
      params.set("sort", sort);

      const res = await fetch(`/api/menu?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as { ok?: boolean; items?: FigmaMenuItem[] };
      if (data.ok) {
        setFilteredItems(data.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [
    selectedCategory,
    selectedMitraId,
    q,
    freeDelivery,
    closingSoon,
    highDiscount,
    sort,
  ]);

  useEffect(() => {
    const timer = setTimeout(loadFiltered, 120);
    return () => clearTimeout(timer);
  }, [loadFiltered]);

  // Featured rows matching Figma 729:1426: "Your Recent Order" & "Your Favorite Order"
  const recentOrderItems = useMemo(() => {
    const priorityNames = ["Truffle Burger", "Chicken Alfredo Pasta", "Mie Goreng"];
    const picked: FigmaMenuItem[] = [];
    for (const name of priorityNames) {
      const found = allItems.find((i) => i.item_name === name);
      if (found) picked.push(found);
    }
    for (const item of allItems) {
      if (picked.length >= 3) break;
      if (!picked.some((p) => p.item_id === item.item_id)) picked.push(item);
    }
    return picked.slice(0, 3);
  }, [allItems]);

  const favoriteRowItems = useMemo(() => {
    const userFavs = allItems.filter((i) => favoriteIds.has(i.item_id));
    if (userFavs.length >= 3) return userFavs.slice(0, 3);
    const fallbackNames = ["Fruit Tart", "Popcorn Chicken", "Avocado Toast"];
    const picked = [...userFavs];
    for (const name of fallbackNames) {
      if (picked.length >= 3) break;
      const found = allItems.find((i) => i.item_name === name);
      if (found && !picked.some((p) => p.item_id === found.item_id)) {
        picked.push(found);
      }
    }
    for (const item of allItems) {
      if (picked.length >= 3) break;
      if (!picked.some((p) => p.item_id === item.item_id)) picked.push(item);
    }
    return picked.slice(0, 3);
  }, [allItems, favoriteIds]);

  const itemsByCategory = useMemo(() => {
    const map = new Map<string, FigmaMenuItem[]>();
    for (const item of allItems) {
      const arr = map.get(item.category_name) ?? [];
      arr.push(item);
      map.set(item.category_name, arr);
    }
    return map;
  }, [allItems]);

  async function handleAddToCart(itemId: number) {
    setAddingId(itemId);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, quantity: 1 }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (res.status === 401) {
        showToast("error", "Silakan login dulu (atau klik Demo Switcher).");
        router.push("/login?next=/menu");
        return;
      }
      if (!res.ok || !data.ok) {
        showToast("error", data.error ?? "Gagal menambah ke keranjang.");
        return;
      }
      window.dispatchEvent(new Event("mb-cart-changed"));
      showToast("success", data.message ?? "Ditambahkan ke keranjang!");
    } finally {
      setAddingId(null);
    }
  }

  async function handleToggleFavorite(itemId: number) {
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    });
    if (res.status === 401) {
      showToast("error", "Login dulu untuk menyimpan favorit.");
      return;
    }
    const data = (await res.json()) as { ok?: boolean; favorited?: boolean };
    if (data.ok) {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (data.favorited) next.add(itemId);
        else next.delete(itemId);
        return next;
      });
      showToast(
        "success",
        data.favorited ? "Disimpan ke Favorit." : "Dihapus dari Favorit."
      );
    }
  }

  async function openDetail(itemId: number) {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/menu/${itemId}`);
      const data = (await res.json()) as {
        ok?: boolean;
        item?: ItemDetailModalData["item"];
        reviews?: ItemDetailModalData["reviews"];
      };
      if (data.ok && data.item) {
        setDetailData({ item: data.item, reviews: data.reviews ?? [] });
      }
    } finally {
      setDetailLoading(false);
    }
  }

  function resetAllFilters() {
    setQ("");
    setSelectedCategory("all");
    setSelectedPartnerId(null);
    setSelectedMitraId(null);
    setFreeDelivery(false);
    setClosingSoon(false);
    setHighDiscount(false);
    setSort("discount");
  }

  function selectCategoryAndScroll(catName: string) {
    setSelectedPartnerId(null);
    setSelectedCategory(catName);
    const el = document.getElementById("catalog-results");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handlePartnerLogoClick(partner: PartnerLogo) {
    if (selectedPartnerId === partner.id) {
      setSelectedPartnerId(null);
      setSelectedCategory("all");
      return;
    }
    setSelectedPartnerId(partner.id);
    setSelectedMitraId(null);
    setSelectedCategory(partner.category);
    const el = document.getElementById("catalog-results");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 bg-white px-4 pt-6 pb-20 sm:px-6 lg:px-8">
      {/* Toast Notification below slim header */}
      {toast && (
        <div
          className={`fixed top-20 right-4 z-50 flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.type === "success"
              ? "border-forest/30 bg-forest text-cream"
              : "border-danger-ink/30 bg-danger-soft text-danger-ink"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.text}</span>
          {toast.type === "success" && (
            <Link
              href="/cart"
              className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-forest hover:bg-cream-muted"
            >
              Lihat Cart
            </Link>
          )}
        </div>
      )}

      {/* Location Pill Row matching Figma 729:1426 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-ink shadow-2xs">
          <MapPin className="h-3.5 w-3.5 text-terracotta" />
          Malang, Jawa Timur
        </span>
        <Link
          href="/cart"
          className="inline-flex items-center gap-1.5 rounded-full bg-forest-soft px-4 py-1.5 text-xs font-semibold text-forest hover:bg-forest hover:text-cream transition"
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          My Cart &amp; Checkout
        </Link>
      </div>

      {/* 1. AUTO-SLIDING HERO CAROUSEL + STATIONARY FLOATING SEARCH BAR */}
      <section className="relative">
        <div
          onMouseEnter={() => setIsHeroHovered(true)}
          onMouseLeave={() => setIsHeroHovered(false)}
          className="relative aspect-[2/1] w-full overflow-hidden rounded-[24px] bg-white shadow-md"
        >
          {/* Seamless horizontal sliding track (3 slides + cloned first slide) */}
          <div
            style={{ transform: `translateX(-${trackIndex * 100}%)` }}
            className={`flex h-full w-full will-change-transform ${
              isTransitioning
                ? "transition-transform duration-700 ease-in-out"
                : "transition-none"
            }`}
          >
            {CAROUSEL_TRACK_SLIDES.map((slide, idx) => (
              <div
                key={`${slide.src}-${idx}`}
                className="h-full w-full shrink-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.src}
                  alt={slide.alt}
                  className="block h-full w-full object-cover object-center"
                />
              </div>
            ))}
          </div>

          {/* Subtle clickable slide indicator dots positioned cleanly above search bar */}
          <div
            role="tablist"
            aria-label="Pilih banner promo"
            className="absolute bottom-9 sm:bottom-11 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 backdrop-blur-xs"
          >
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = activeSlide === idx;
              return (
                <button
                  key={slide.src}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Banner ${idx + 1}: ${slide.alt}`}
                  onClick={() => goToSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    isActive
                      ? "w-6 bg-white shadow-xs"
                      : "w-2 bg-white/60 hover:bg-white/90"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Overlapping Floating Pill Search Bar — stays completely fixed while slides transition */}
        <div className="relative z-20 mx-auto -mt-6 sm:-mt-7 max-w-2xl px-2">
          <div className="relative flex items-center rounded-full border border-neutral-200 bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
            <Search className="pointer-events-none absolute left-5 h-5 w-5 text-ink-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="What are you craving.."
              className="h-14 w-full rounded-full bg-transparent pl-13 pr-12 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="absolute right-4 rounded-full p-1 text-ink-muted hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. FOUR ELEVATED QUICK-FILTER CARDS (Exact Figma 729:1426) */}
      <section className="mx-auto mt-9 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5">
        <button
          type="button"
          onClick={() =>
            setSort((prev) => (prev === "nearest" ? "discount" : "nearest"))
          }
          className={`flex flex-col items-center justify-center rounded-2xl border bg-white px-4 py-5 shadow-[0_6px_20px_rgba(0,0,0,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(0,0,0,0.12)] cursor-pointer ${
            sort === "nearest"
              ? "border-forest ring-2 ring-forest/25 bg-forest-soft/35"
              : "border-neutral-200/70"
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft/70 text-[#C82A2A]">
            <MapPin className="h-6 w-6" />
          </span>
          <span className="mt-3 font-heading text-xs font-bold text-ink sm:text-sm">
            Near You
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFreeDelivery((v) => !v)}
          className={`flex flex-col items-center justify-center rounded-2xl border bg-white px-4 py-5 shadow-[0_6px_20px_rgba(0,0,0,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(0,0,0,0.12)] cursor-pointer ${
            freeDelivery
              ? "border-forest ring-2 ring-forest/25 bg-forest-soft/35"
              : "border-neutral-200/70"
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest-soft text-forest">
            <Truck className="h-6 w-6" />
          </span>
          <span className="mt-3 font-heading text-xs font-bold text-ink sm:text-sm">
            Free Delivery
          </span>
        </button>

        <button
          type="button"
          onClick={() => setClosingSoon((v) => !v)}
          className={`flex flex-col items-center justify-center rounded-2xl border bg-white px-4 py-5 shadow-[0_6px_20px_rgba(0,0,0,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(0,0,0,0.12)] cursor-pointer ${
            closingSoon
              ? "border-forest ring-2 ring-forest/25 bg-forest-soft/35"
              : "border-neutral-200/70"
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-ink">
            <Moon className="h-6 w-6" />
          </span>
          <span className="mt-3 font-heading text-xs font-bold text-ink sm:text-sm">
            Closing Soon
          </span>
        </button>

        <button
          type="button"
          onClick={() => setHighDiscount((v) => !v)}
          className={`flex flex-col items-center justify-center rounded-2xl border bg-white px-4 py-5 shadow-[0_6px_20px_rgba(0,0,0,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(0,0,0,0.12)] cursor-pointer ${
            highDiscount
              ? "border-terracotta ring-2 ring-terracotta/25 bg-terracotta-soft/45"
              : "border-neutral-200/70"
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-terracotta text-cream">
            <Percent className="h-6 w-6" />
          </span>
          <span className="mt-3 font-heading text-xs font-bold text-ink sm:text-sm">
            +40% discount
          </span>
        </button>
      </section>

      {/* 3. PARTNER RESTAURANT LOGOS ROW (Exact Figma 729:1426) */}
      <section
        aria-label="Partner Restaurants"
        className="mt-10 flex items-center justify-between gap-8 md:gap-10 overflow-x-auto py-3 px-2"
      >
        {PARTNER_LOGOS.map((partner) => {
          const active = selectedPartnerId === partner.id;
          return (
            <button
              key={partner.id}
              type="button"
              title={partner.name}
              aria-label={`Filter menu ${partner.name}`}
              onClick={() => handlePartnerLogoClick(partner)}
              className={`group flex h-16 w-16 md:h-[72px] md:w-[72px] shrink-0 items-center justify-center rounded-full bg-white p-1 transition duration-200 cursor-pointer ${
                active
                  ? "ring-3 ring-forest scale-105 shadow-md"
                  : "hover:scale-110"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={partner.src}
                alt={partner.name}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            </button>
          );
        })}
      </section>

      {/* 4. DISCOVERY SECTIONS (Shown when no active filter/search, exact Figma 729:1426 flow) */}
      {!hasActiveFilter && allItems.length > 0 && (
        <div className="mt-12 space-y-14">
          {/* Your Recent Order */}
          <section>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-xl font-extrabold text-ink sm:text-2xl">
                Your Recent Order
              </h2>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("catalog-results");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                className="rounded-full border border-ink/30 bg-surface px-4 py-1 text-xs font-semibold text-ink hover:border-forest hover:text-forest transition cursor-pointer"
              >
                See more
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-3">
              {recentOrderItems.map((item) => (
                <FigmaMenuCard
                  key={`recent-${item.item_id}`}
                  item={item}
                  isFavorite={favoriteIds.has(item.item_id)}
                  adding={addingId === item.item_id}
                  onAddToCart={handleAddToCart}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenDetail={openDetail}
                />
              ))}
            </div>
          </section>

          {/* Your Favorite Order */}
          <section>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-xl font-extrabold text-ink sm:text-2xl">
                Your Favorite Order
              </h2>
              <Link
                href="/favorites"
                className="rounded-full border border-ink/30 bg-surface px-4 py-1 text-xs font-semibold text-ink hover:border-forest hover:text-forest transition"
              >
                See more
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-3">
              {favoriteRowItems.map((item) => (
                <FigmaMenuCard
                  key={`fav-${item.item_id}`}
                  item={item}
                  isFavorite={favoriteIds.has(item.item_id)}
                  adding={addingId === item.item_id}
                  onAddToCart={handleAddToCart}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenDetail={openDetail}
                />
              ))}
            </div>
          </section>

          {/* Choose Your Favorite Food — Exact Figma 6-Category Editorial Bento */}
          <section>
            <h2 className="font-heading text-xl font-extrabold text-ink sm:text-2xl">
              Choose Your Favorite Food
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              {(
                [
                  {
                    name: "Fast Food",
                    bg: "bg-[#8E4B4E]",
                    pill: "bg-[#6D2427] text-white",
                    span: "md:col-span-1",
                    count: 2,
                  },
                  {
                    name: "Dessert",
                    bg: "bg-[#CFAAB0]",
                    pill: "bg-[#9E6772] text-white",
                    span: "md:col-span-1",
                    count: 2,
                  },
                  {
                    name: "Main Course",
                    bg: "bg-[#CE926D]",
                    pill: "bg-[#A46744] text-white",
                    span: "md:col-span-2",
                    count: 4,
                  },
                  {
                    name: "Snacks",
                    bg: "bg-[#9F775D]",
                    pill: "bg-[#7A553E] text-white",
                    span: "md:col-span-1",
                    count: 2,
                  },
                  {
                    name: "Indonesian Course",
                    bg: "bg-[#93AB85]",
                    pill: "bg-[#3F5C3A] text-white",
                    span: "md:col-span-1",
                    count: 2,
                  },
                  {
                    name: "Healthy Course",
                    bg: "bg-[#AAB593]",
                    pill: "bg-[#1E4618] text-cream",
                    span: "md:col-span-2",
                    count: 4,
                  },
                ] as const
              ).map((cat) => {
                const catItems = (itemsByCategory.get(cat.name) ?? [])
                  .filter((i) => Boolean(i.image_url))
                  .slice(0, cat.count);
                const fallbackSlice =
                  catItems.length > 0
                    ? catItems
                    : (itemsByCategory.get(cat.name) ?? []).slice(0, cat.count);

                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => selectCategoryAndScroll(cat.name)}
                    className={`${cat.span} ${cat.bg} group relative flex flex-col items-center justify-between overflow-hidden rounded-[26px] p-5 text-left shadow-sm transition hover:shadow-md cursor-pointer`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`rounded-full px-3.5 py-1 text-xs font-bold shadow-2xs ${cat.pill}`}
                      >
                        {cat.name}
                      </span>
                      <span className="text-[11px] font-semibold text-white/90 group-hover:underline">
                        Lihat semua →
                      </span>
                    </div>

                    <div
                      className={`mt-5 grid w-full gap-4 ${
                        cat.count === 4
                          ? "grid-cols-2 sm:grid-cols-4"
                          : "grid-cols-2"
                      }`}
                    >
                      {fallbackSlice.map((dish) => (
                        <div
                          key={dish.item_id}
                          className="relative flex flex-col items-center"
                        >
                          <div className="relative h-28 w-28 sm:h-32 sm:w-32 overflow-hidden rounded-full border-[3px] border-white bg-white shadow-md transition-transform duration-300 group-hover:scale-105">
                            {dish.image_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={dish.image_url}
                                alt={dish.item_name}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-cream-muted text-forest/60">
                                <UtensilsCrossed className="h-6 w-6" />
                              </div>
                            )}
                          </div>
                          <span className="absolute top-0 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#F7DE6F] font-heading text-[11px] font-extrabold text-[#1E291B] shadow-sm">
                            {formatShortPriceK(dish.discounted_price)}
                          </span>
                          <span className="mt-2 max-w-[125px] truncate text-xs font-bold text-white drop-shadow-xs">
                            {dish.item_name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* 5. FULL / FILTERED CATALOG GRID (Using Exact Figma Cards) */}
      <section
        id="catalog-results"
        className="mt-14 scroll-mt-24 space-y-6"
      >
        <div className="flex flex-col gap-3 border-b border-neutral-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-forest sm:text-2xl">
              {selectedPartnerId
                ? `${PARTNER_LOGOS.find((p) => p.id === selectedPartnerId)?.name ?? "Partner"} · ${selectedCategory}`
                : selectedCategory !== "all"
                  ? selectedCategory
                  : selectedMitraId
                    ? stores.find((s) => s.mitra_id === selectedMitraId)
                        ?.business_name ?? "Partner Menu"
                    : hasActiveFilter
                      ? "Hasil Pencarian & Filter"
                      : "Explore All Surplus Menu"}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Menampilkan{" "}
              <strong className="text-forest">{filteredItems.length}</strong>{" "}
              menu surplus aktif dari PostgreSQL.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="rounded-full border border-terracotta px-3.5 py-1.5 text-xs font-semibold text-terracotta hover:bg-terracotta hover:text-cream transition cursor-pointer"
              >
                Reset Filter
              </button>
            )}
            {stores.length > 0 && (
              <select
                value={selectedMitraId ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedPartnerId(null);
                  setSelectedMitraId(val ? Number(val) : null);
                }}
                className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-ink focus:border-forest focus:outline-none"
              >
                <option value="">Semua Mitra Malang</option>
                {stores.map((st) => (
                  <option key={st.mitra_id} value={st.mitra_id}>
                    {st.business_name} ({st.active_items})
                  </option>
                ))}
              </select>
            )}
            <select
              value={sort}
              onChange={(e) =>
                setSort(
                  e.target.value as
                    | "discount"
                    | "nearest"
                    | "price_asc"
                    | "rating"
                )
              }
              className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-ink focus:border-forest focus:outline-none"
            >
              <option value="discount">Diskon Tertinggi</option>
              <option value="price_asc">Harga Termurah</option>
              <option value="rating">Rating Tertinggi</option>
              <option value="nearest">Restoran Terdekat</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedPartnerId(null);
              setSelectedCategory("all");
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
              selectedCategory === "all"
                ? "bg-forest text-cream"
                : "border border-neutral-200 bg-white text-ink-muted hover:text-forest"
            }`}
          >
            All ({allItems.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.category_id}
              type="button"
              onClick={() => {
                setSelectedPartnerId(null);
                setSelectedCategory(cat.category_name);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedCategory === cat.category_name
                  ? "bg-forest text-cream"
                  : "border border-neutral-200 bg-white text-ink-muted hover:text-forest"
              }`}
            >
              {cat.category_name} ({cat.item_count})
            </button>
          ))}
        </div>

        {/* 3-Column Figma Card Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="mt-14 h-72 animate-pulse rounded-[28px] bg-neutral-100"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-3xl border border-neutral-200 bg-white p-12 text-center">
            <p className="font-heading text-lg font-bold text-forest">
              Tidak ada menu surplus yang cocok
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Coba ubah kata kunci atau reset filter yang sedang aktif.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 rounded-full bg-forest px-5 py-2 text-xs font-semibold text-cream cursor-pointer"
            >
              Tampilkan Semua Menu
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <FigmaMenuCard
                key={item.item_id}
                item={item}
                isFavorite={favoriteIds.has(item.item_id)}
                adding={addingId === item.item_id}
                onAddToCart={handleAddToCart}
                onToggleFavorite={handleToggleFavorite}
                onOpenDetail={openDetail}
              />
            ))}
          </div>
        )}
      </section>

      {/* Detail & Reviews Modal */}
      {(detailData || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-cream-border bg-surface shadow-2xl">
            {detailLoading || !detailData ? (
              <p className="p-10 text-center text-sm text-ink-muted">
                Memuat detail menu &amp; ulasan...
              </p>
            ) : (
              <div>
                <div className="relative h-56 w-full overflow-hidden bg-cream-muted">
                  {detailData.item.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={detailData.item.image_url}
                      alt={detailData.item.item_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-forest/60">
                      <UtensilsCrossed className="h-10 w-10" />
                      <span className="mt-2 text-xs font-semibold">
                        Foto resmi untuk {detailData.item.item_name} belum tersedia
                      </span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
                  <span className="absolute top-3 left-3 rounded-full bg-[#F7DE6F] px-3 py-1 text-xs font-extrabold text-[#1E4618] shadow-sm">
                    {formatShortPriceK(detailData.item.discounted_price)} ·{" "}
                    {detailData.item.discount_percent}% OFF
                  </span>
                  <button
                    type="button"
                    onClick={() => setDetailData(null)}
                    aria-label="Tutup modal"
                    className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/95 text-ink shadow-md hover:bg-surface cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs font-semibold text-forest">
                    <Store className="h-3.5 w-3.5" />
                    <span>
                      {detailData.item.business_name} ·{" "}
                      {detailData.item.category_name}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-heading text-xl font-extrabold text-ink">
                    {detailData.item.item_name}
                  </h3>
                  <p className="mt-1.5 text-sm text-ink-muted">
                    {detailData.item.description}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-cream p-4 text-xs">
                    <div>
                      <p className="text-ink-muted">Harga Surplus</p>
                      <p className="mt-0.5 font-heading text-lg font-extrabold text-forest">
                        {formatRupiah(detailData.item.discounted_price)}{" "}
                        <span className="text-xs font-normal text-ink-muted line-through">
                          {formatRupiah(detailData.item.original_price)}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-ink-muted">Jam Pickup &amp; Stok</p>
                      <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-ink">
                        <Clock className="h-3.5 w-3.5 text-terracotta" />
                        {formatTimeRange(
                          detailData.item.pickup_start,
                          detailData.item.pickup_end
                        )}{" "}
                        · {detailData.item.stock_quantity} porsi
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-ink-muted">Alamat Restoran</p>
                      <p className="mt-0.5 font-semibold text-ink">
                        {detailData.item.address}, {detailData.item.city}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <h4 className="font-heading text-sm font-bold text-ink">
                      Ulasan Pelanggan ({detailData.reviews.length})
                    </h4>
                    {detailData.reviews.length === 0 ? (
                      <p className="mt-2 text-xs text-ink-muted">
                        Belum ada ulasan untuk menu ini.
                      </p>
                    ) : (
                      <div className="mt-2.5 space-y-2.5">
                        {detailData.reviews.map((rev) => (
                          <div
                            key={rev.review_id}
                            className="rounded-2xl border border-cream-border bg-cream-elevated p-3.5"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-ink">
                                {rev.full_name ?? rev.username}
                              </span>
                              <span className="inline-flex items-center gap-1 font-bold text-amber-ink">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                                {rev.rating}.0
                              </span>
                            </div>
                            {rev.comment && (
                              <p className="mt-1 text-xs text-ink-muted">
                                &ldquo;{rev.comment}&rdquo;
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailData(null)}
                      className="h-10 rounded-xl border border-cream-border px-4 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Tutup
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleAddToCart(detailData.item.item_id);
                        setDetailData(null);
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-forest px-5 text-xs font-semibold text-cream hover:bg-forest-hover cursor-pointer"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Tambah ke Keranjang
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
