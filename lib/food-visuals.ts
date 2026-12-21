export interface CategoryVisual {
  bgClass: string;
  accentText: string;
  cardBg: string;
  tagline: string;
}

const CATEGORY_MAP: Record<string, CategoryVisual> = {
  "Fast Food": {
    bgClass: "from-[#F7E7D5] to-[#EBD2B7]",
    accentText: "text-terracotta",
    cardBg: "#7B2828",
    tagline: "Burger, pizza & wraps hangat",
  },
  Dessert: {
    bgClass: "from-[#F9E6E2] to-[#F0CFC6]",
    accentText: "text-[#9A4B3C]",
    cardBg: "#B68690",
    tagline: "Cake, pastry & manis pilihan",
  },
  "Main Course": {
    bgClass: "from-[#E6EEDF] to-[#CFE0C3]",
    accentText: "text-forest",
    cardBg: "#C18560",
    tagline: "Steak, rice bowl & pasta",
  },
  Snacks: {
    bgClass: "from-[#FBF0D9] to-[#F2DCA8]",
    accentText: "text-amber-ink",
    cardBg: "#8B6952",
    tagline: "Camilan renyah siap santap",
  },
  "Indonesian Course": {
    bgClass: "from-[#EFE5D6] to-[#DFCCB0]",
    accentText: "text-terracotta",
    cardBg: "#5B7852",
    tagline: "Masakan Nusantara autentik",
  },
  "Healthy Course": {
    bgClass: "from-[#E2EFE2] to-[#C6DEC5]",
    accentText: "text-forest",
    cardBg: "#6E7F56",
    tagline: "Salad segar, sup & poke bowl",
  },
};

export function getCategoryVisual(categoryName?: string | null): CategoryVisual {
  if (categoryName && CATEGORY_MAP[categoryName]) {
    return CATEGORY_MAP[categoryName];
  }
  return {
    bgClass: "from-cream to-cream-muted",
    accentText: "text-forest",
    cardBg: "#1E4618",
    tagline: "Surplus meal pilihan",
  };
}

/**
 * Mengembalikan image_url yang valid dari database (path lokal, HTTPS, atau Base64 Data URL).
 * Sengaja TIDAK menukar ke foto makanan lain jika image_url kosong agar tidak menyesatkan.
 */
export function resolveMenuImage(imageUrl?: string | null): string | null {
  if (imageUrl && imageUrl.trim().length > 0) {
    return imageUrl.trim();
  }
  return null;
}

const DATA_IMAGE_URL_RE =
  /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_DATA_URL_CHARS = 2_800_000; // ~2MB raw binary encoded as base64

/**
 * Validasi aman untuk kolom `menu_items.image_url` (path relatif, URL HTTP/HTTPS, atau Base64 Data URL).
 */
export function validateMenuImageUrl(
  raw?: string | null
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  if (trimmed.startsWith("data:")) {
    if (trimmed.length > MAX_DATA_URL_CHARS) {
      return {
        ok: false,
        error: "Ukuran gambar terkompresi terlalu besar untuk disimpan (maks 2MB).",
      };
    }
    if (!DATA_IMAGE_URL_RE.test(trimmed)) {
      return {
        ok: false,
        error: "Format Base64 Data URL gambar harus JPG, PNG, atau WEBP.",
      };
    }
    return { ok: true, value: trimmed };
  }
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    if (trimmed.length > 2048) {
      return { ok: false, error: "URL foto terlalu panjang." };
    }
    return { ok: true, value: trimmed };
  }
  return { ok: false, error: "Format URL foto tidak valid." };
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; badgeClass: string; stepIndex: number }
> = {
  ordered: {
    label: "Menunggu Konfirmasi",
    badgeClass: "bg-amber-soft text-amber-ink",
    stepIndex: 0,
  },
  prepared: {
    label: "Disiapkan / Siap Diambil",
    badgeClass: "bg-forest-soft text-forest",
    stepIndex: 1,
  },
  on_delivery: {
    label: "Dalam Pengantaran",
    badgeClass: "bg-terracotta-soft text-terracotta",
    stepIndex: 2,
  },
  picked_up: {
    label: "Selesai (Picked Up)",
    badgeClass: "bg-forest text-cream",
    stepIndex: 3,
  },
  arrived: {
    label: "Selesai (Delivered)",
    badgeClass: "bg-forest text-cream",
    stepIndex: 3,
  },
  declined: {
    label: "Ditolak Mitra",
    badgeClass: "bg-danger-soft text-danger-ink",
    stepIndex: -1,
  },
  cancelled: {
    label: "Dibatalkan",
    badgeClass: "bg-danger-soft text-danger-ink",
    stepIndex: -1,
  },
};
