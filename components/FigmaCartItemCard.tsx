"use client";

import { Minus, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { resolveMenuImage } from "@/lib/food-visuals";

export interface CartItemCardData {
  cart_item_id: number;
  item_id: number;
  quantity: number;
  item_name: string;
  description: string | null;
  category_name: string;
  original_price: number;
  discount_percent: number;
  unit_price: number;
  subtotal: number;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
}

const TILE_BG_BY_CATEGORY: Record<string, string> = {
  "Fast Food": "bg-[#7B1E20]",
  Dessert: "bg-[#E2C8CA]",
  "Main Course": "bg-[#A86E4E]",
  Snacks: "bg-[#7A5943]",
  "Indonesian Course": "bg-[#4E6E46]",
  "Healthy Course": "bg-[#1E4618]",
};

export function formatRpDot(value: number): string {
  const n = Math.round(value);
  return `Rp.${n.toLocaleString("id-ID")}`;
}

export function formatNumberId(value: number): string {
  return Math.round(value).toLocaleString("id-ID");
}

interface FigmaCartItemCardProps {
  item: CartItemCardData;
  busy?: boolean;
  onUpdateQty: (cartItemId: number, nextQty: number) => void;
  onRemove?: (cartItemId: number) => void;
}

export function FigmaCartItemCard({
  item,
  busy = false,
  onUpdateQty,
  onRemove,
}: FigmaCartItemCardProps) {
  const tileBg = TILE_BG_BY_CATEGORY[item.category_name] ?? "bg-[#7B1E20]";
  const imgSrc = resolveMenuImage(item.image_url);
  const originalLineTotal = item.original_price * item.quantity;

  return (
    <div className="relative flex items-stretch pt-2 pr-2.5">
      {/* Left Colored Rounded-Top Photo Tile (Exact Figma Cart/Checkout style) */}
      <div
        className={`relative z-10 flex w-28 sm:w-36 shrink-0 items-center justify-center overflow-hidden rounded-t-[26px] rounded-b-lg shadow-sm ${tileBg}`}
      >
        <div className="aspect-[1/1.05] w-full p-2.5 flex items-center justify-center">
          {imgSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imgSrc}
              alt={item.item_name}
              loading="lazy"
              className="h-full w-full rounded-xl object-cover shadow-md"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center rounded-xl bg-white/15 px-2 text-center text-white/90">
              <UtensilsCrossed className="h-6 w-6" />
              <span className="mt-1 text-[10px] font-semibold leading-tight line-clamp-2">
                {item.item_name}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Right White Info Card Panel attached cleanly to colored tile */}
      <div className="relative my-2.5 -ml-2 flex flex-1 flex-col justify-between rounded-r-2xl border border-neutral-100 bg-white py-3.5 pr-4 pl-5 sm:pl-6 shadow-[0_6px_18px_rgba(0,0,0,0.08)] min-w-0">
        {/* Signature Yellow Scalloped Starburst Discount Seal at Top-Right */}
        {item.discount_percent > 0 && (
          <div
            aria-label={`Diskon ${item.discount_percent} persen`}
            className="pointer-events-none select-none absolute -top-3.5 -right-3 z-20 flex h-12 w-12 items-center justify-center drop-shadow-xs"
          >
            <svg
              viewBox="0 0 64 64"
              className="absolute inset-0 h-full w-full fill-[#F8E25B]"
              aria-hidden="true"
            >
              <path d="M32 2 L37.2 7.4 L44.4 5.2 L47.1 12.1 L54.6 12.9 L54.2 20.4 L60.6 24.3 L57.2 31 L61.5 37.1 L55.8 41.9 L57.3 49.3 L50.1 51.3 L48.5 58.7 L41.1 57.6 L36.7 63.6 L30.4 59.6 L24 63.1 L19.8 56.9 L12.3 57.7 L11 50.3 L3.9 48 L5.7 40.7 L0.2 35.7 L4.8 29.8 L1.7 23 L8.2 19.3 L8.2 11.8 L15.7 11.3 L18.7 4.5 L25.8 7 Z" />
            </svg>
            <span className="relative z-10 font-heading text-[12px] font-extrabold tracking-tight text-[#4B4620]">
              {item.discount_percent}%
            </span>
          </div>
        )}

        {/* Menu Title & Short Description */}
        <div className="pr-9">
          <h3 className="font-heading text-sm sm:text-[15px] font-bold text-ink line-clamp-1">
            {item.item_name}
          </h3>
          <p className="mt-0.5 text-[11px] leading-snug text-ink-muted line-clamp-2">
            {item.description ??
              "Surplus meal segar siap dinikmati dengan harga hemat."}
          </p>
        </div>

        {/* Bottom Row: Stepper (- qty +) on left & Strikethrough + Bold Price on right */}
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              aria-label={`Kurangi jumlah ${item.item_name}`}
              onClick={() => onUpdateQty(item.cart_item_id, item.quantity - 1)}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-neutral-400 text-ink transition hover:border-forest hover:text-forest disabled:opacity-40 cursor-pointer"
            >
              <Minus className="h-3 w-3 stroke-[2.2]" />
            </button>

            <span className="min-w-[18px] text-center text-xs font-semibold text-ink">
              {item.quantity}
            </span>

            <button
              type="button"
              disabled={busy || item.quantity >= item.stock_quantity}
              aria-label={`Tambah jumlah ${item.item_name}`}
              onClick={() => onUpdateQty(item.cart_item_id, item.quantity + 1)}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-neutral-400 text-ink transition hover:border-forest hover:text-forest disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-3 w-3 stroke-[2.2]" />
            </button>

            {onRemove && (
              <button
                type="button"
                disabled={busy}
                aria-label={`Hapus ${item.item_name}`}
                title="Hapus item"
                onClick={() => onRemove(item.cart_item_id)}
                className="ml-1 rounded-full p-1 text-neutral-400 hover:bg-danger-soft hover:text-danger-ink transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-baseline gap-1.5 text-right">
            <span className="text-[10px] sm:text-[11px] text-neutral-400 line-through">
              {formatRpDot(originalLineTotal)}
            </span>
            <span className="text-xs sm:text-[13px] font-bold text-ink">
              {formatRpDot(item.subtotal)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
