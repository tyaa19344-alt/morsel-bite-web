"use client";

import { Clock, Heart, Plus, Star, Truck, UtensilsCrossed } from "lucide-react";
import { formatRupiah, formatTimeRange } from "@/lib/format";

export interface FigmaMenuItem {
  item_id: number;
  category_id: number;
  category_name: string;
  item_name: string;
  description: string | null;
  mitra_id: number;
  business_name: string;
  address: string | null;
  city: string | null;
  free_delivery: boolean;
  original_price: number;
  discount_percent: number;
  discounted_price: number;
  rating: number;
  review_count: number;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
  distance_km: number | null;
}

const CATEGORY_CARD_THEME: Record<
  string,
  { bg: string; pillBg: string; border: string }
> = {
  "Fast Food": {
    bg: "bg-[#7B2828]",
    pillBg: "bg-white/20 hover:bg-white/30",
    border: "border-[#993E3E]",
  },
  Dessert: {
    bg: "bg-[#9E6772]",
    pillBg: "bg-white/20 hover:bg-white/30",
    border: "border-[#B8838D]",
  },
  "Main Course": {
    bg: "bg-[#A86E4E]",
    pillBg: "bg-white/20 hover:bg-white/30",
    border: "border-[#C28A69]",
  },
  Snacks: {
    bg: "bg-[#7A5943]",
    pillBg: "bg-white/20 hover:bg-white/30",
    border: "border-[#96735B]",
  },
  "Indonesian Course": {
    bg: "bg-[#3F5C3A]",
    pillBg: "bg-white/20 hover:bg-white/30",
    border: "border-[#567650]",
  },
  "Healthy Course": {
    bg: "bg-[#1E4618]",
    pillBg: "bg-white/20 hover:bg-white/30",
    border: "border-[#316329]",
  },
};

export function formatShortPriceK(price: number): string {
  const k = price / 1000;
  if (Number.isInteger(k)) return `${k}k`;
  return `${k.toFixed(1).replace(/\.0$/, "")}k`;
}

interface FigmaMenuCardProps {
  item: FigmaMenuItem;
  isFavorite: boolean;
  adding: boolean;
  onAddToCart: (itemId: number) => void;
  onToggleFavorite: (itemId: number) => void;
  onOpenDetail: (itemId: number) => void;
}

export function FigmaMenuCard({
  item,
  isFavorite,
  adding,
  onAddToCart,
  onToggleFavorite,
  onOpenDetail,
}: FigmaMenuCardProps) {
  const theme =
    CATEGORY_CARD_THEME[item.category_name] ?? CATEGORY_CARD_THEME["Healthy Course"];

  return (
    <article className="group relative pt-16 flex flex-col">
      {/* Colored Rounded Card Body matching Figma 729:1426 */}
      <div
        className={`relative flex flex-1 flex-col items-center rounded-[28px] border ${theme.border} ${theme.bg} px-5 pt-24 pb-5 text-center text-white shadow-md transition-transform duration-300 group-hover:-translate-y-1`}
      >
        {/* Overlapping Circular Dish Image sitting cleanly above top edge */}
        <button
          type="button"
          onClick={() => onOpenDetail(item.item_id)}
          aria-label={`Lihat detail ${item.item_name}`}
          className="absolute -top-14 left-1/2 -translate-x-1/2 h-36 w-36 overflow-hidden rounded-full border-4 border-white bg-white shadow-xl transition-transform duration-300 group-hover:scale-105 cursor-pointer"
        >
          {item.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image_url}
              alt={item.item_name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-cream-muted px-3 text-center text-ink-muted">
              <UtensilsCrossed className="h-7 w-7 text-forest/60" />
              <span className="mt-1 text-[10px] font-semibold leading-tight text-forest/80 line-clamp-2">
                {item.item_name}
              </span>
            </div>
          )}
        </button>

        {/* Signature Figma Yellow Scalloped/Burst Price Badge on left side */}
        <div
          className="absolute -left-2.5 top-16 z-10 flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#D4B038] bg-[#F7DE6F] text-[#1D261B] shadow-md -rotate-6"
          title={`Harga asli ${formatRupiah(item.original_price)} (Diskon ${item.discount_percent}%)`}
        >
          <span className="font-heading text-sm font-extrabold leading-none">
            {formatShortPriceK(item.discounted_price)}
          </span>
          <span className="mt-0.5 text-[9px] font-bold leading-none text-[#7B2828]">
            -{item.discount_percent}%
          </span>
        </div>

        {/* Top-Right Favorite Toggle (safely inset inside card) */}
        <button
          type="button"
          onClick={() => onToggleFavorite(item.item_id)}
          aria-label={isFavorite ? "Hapus dari favorit" : "Simpan ke favorit"}
          className="absolute top-3.5 right-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 backdrop-blur-xs hover:bg-white/30 transition cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${
              isFavorite ? "fill-[#F7DE6F] text-[#F7DE6F]" : "text-white"
            }`}
          />
        </button>

        {/* Title (consistent 1-line) */}
        <button
          type="button"
          onClick={() => onOpenDetail(item.item_id)}
          className="mt-1 font-heading text-lg font-extrabold leading-snug text-white line-clamp-1 hover:underline cursor-pointer"
        >
          {item.item_name}
        </button>

        {/* Description (consistent 2-line box) */}
        <p className="mt-1.5 h-9 text-xs leading-[1.45] text-white/85 line-clamp-2">
          {item.description ?? "Surplus meal segar siap diambil sebelum jam tutup."}
        </p>

        {/* Single-line Restaurant + Pickup + Stock Metadata */}
        <div className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-black/20 px-3 py-1.5 text-[11px] text-white/90 whitespace-nowrap overflow-hidden">
          <span className="truncate font-semibold">{item.business_name}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Clock className="h-3 w-3 text-[#F7DE6F]" />
            {formatTimeRange(item.pickup_start, item.pickup_end)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0 font-bold text-[#F7DE6F]">
            Sisa {item.stock_quantity}
          </span>
        </div>

        {/* Optional Free Delivery Pill + Original Price Reference */}
        <div className="mt-2.5 flex min-h-[22px] items-center justify-center gap-2 text-[11px]">
          <span className="text-white/65 line-through">
            {formatRupiah(item.original_price)}
          </span>
          {item.free_delivery && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-[#F7DE6F]">
              <Truck className="h-3 w-3" />
              Free Delivery
            </span>
          )}
        </div>

        {/* Bottom Row: Star Rating + Detail + Frosted "(+) Add to Cart" Pill (Exact Figma layout) */}
        <div className="mt-auto pt-4 flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-white">
              <Star className="h-4 w-4 fill-[#F7DE6F] text-[#F7DE6F]" />
              {item.rating > 0 ? item.rating.toFixed(1).replace(".", ",") : "Baru"}
            </span>
            <button
              type="button"
              onClick={() => onOpenDetail(item.item_id)}
              className="text-[11px] font-medium text-white/75 underline decoration-white/40 underline-offset-2 hover:text-white cursor-pointer"
            >
              Detail
            </button>
          </div>

          <button
            type="button"
            disabled={adding}
            onClick={() => onAddToCart(item.item_id)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full ${theme.pillBg} px-4 text-xs font-semibold text-white backdrop-blur-xs transition disabled:opacity-50 cursor-pointer`}
          >
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-[#1E4618]">
              <Plus className="h-3 w-3 stroke-[3]" />
            </span>
            <span>{adding ? "Adding..." : "Add to Cart"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
