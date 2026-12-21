import type { UserRole } from "./types";

export function formatRupiah(amount: number | string): string {
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(num)) return "Rp 0";
  return `Rp ${Math.round(num).toLocaleString("id-ID")}`;
}

export function calculateDiscountedPrice(
  originalPrice: number | string,
  discountPercent: number
): number {
  const price = typeof originalPrice === "string" ? Number(originalPrice) : originalPrice;
  if (!Number.isFinite(price)) return 0;
  return Math.round((price * (100 - discountPercent)) / 100);
}

export function formatShortTime(time?: string | null): string {
  if (!time) return "-";
  return time.slice(0, 5);
}

export function formatTimeRange(
  start?: string | null,
  end?: string | null
): string {
  if (!start && !end) return "-";
  return `${formatShortTime(start)} - ${formatShortTime(end)}`;
}

export function formatDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

export function getRoleDashboardPath(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "mitra":
      return "/mitra";
    case "customer":
    default:
      return "/";
  }
}
