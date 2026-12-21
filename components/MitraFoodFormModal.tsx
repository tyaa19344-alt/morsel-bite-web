"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Clock,
  ImagePlus,
  RefreshCw,
  Trash2,
  UploadCloud,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { calculateDiscountedPrice, formatRupiah } from "@/lib/format";
import { resolveMenuImage } from "@/lib/food-visuals";

export interface FoodFormCategory {
  category_id: number;
  category_name: string;
}

export interface EditableFoodItem {
  item_id: number;
  category_id: number;
  item_name: string;
  description: string | null;
  original_price: number;
  discount_percent: number;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
  approval_status?: "pending" | "approved" | "rejected";
}

interface MitraFoodFormModalProps {
  open: boolean;
  editingItem: EditableFoodItem | null;
  categories: FoodFormCategory[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const MAX_INPUT_BYTES = 5 * 1024 * 1024; // Input gambar mentah hingga 5MB
const TARGET_COMPRESSED_BYTES = 450 * 1024; // Target optimal untuk disimpan sbg Base64 Data URL di PostgreSQL
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getExistingImageLabel(imageUrl: string | null): string {
  if (!imageUrl) return "Foto menu aktif";
  if (imageUrl.startsWith("data:image/")) {
    return "Foto terunggah (Base64)";
  }
  return imageUrl.split("/").pop() ?? "Foto menu aktif";
}

function renderToCanvasBlob(
  img: HTMLImageElement,
  maxDimension: number,
  mimeType: "image/webp" | "image/jpeg",
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    const scale = Math.min(
      1,
      maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      resolve(null);
      return;
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Kompresi gambar ringan di browser sebelum diunggah & disimpan sebagai Base64 Data URL
 * agar ringan di Neon PostgreSQL dan aman dari batas body Vercel Serverless.
 */
async function compressImageForUpload(file: File): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar."));
      el.src = objectUrl;
    });

    const baseName = file.name.replace(/\.[^.]+$/, "") || "menu-photo";
    const attempts: Array<{
      maxDim: number;
      mime: "image/webp" | "image/jpeg";
      quality: number;
    }> = [
      { maxDim: 960, mime: "image/webp", quality: 0.78 },
      { maxDim: 960, mime: "image/jpeg", quality: 0.78 },
      { maxDim: 720, mime: "image/jpeg", quality: 0.65 },
    ];

    let bestBlob: Blob | null = null;
    for (const attempt of attempts) {
      const blob = await renderToCanvasBlob(
        img,
        attempt.maxDim,
        attempt.mime,
        attempt.quality
      );
      if (!blob) continue;
      if (!bestBlob || blob.size < bestBlob.size) {
        bestBlob = blob;
      }
      if (blob.size <= TARGET_COMPRESSED_BYTES) {
        bestBlob = blob;
        break;
      }
    }

    if (!bestBlob) return file;
    // Jika file asli sudah jauh lebih kecil dan dimensi tidak besar, pertahankan aslinya
    if (
      file.size <= TARGET_COMPRESSED_BYTES &&
      file.size <= bestBlob.size &&
      Math.max(img.naturalWidth, img.naturalHeight) <= 1024
    ) {
      return file;
    }

    const outExt = bestBlob.type === "image/webp" ? "webp" : "jpg";
    return new File([bestBlob], `${baseName}.${outExt}`, {
      type: bestBlob.type || "image/jpeg",
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function MitraFoodFormModal(props: MitraFoodFormModalProps) {
  if (!props.open) return null;
  const modalKey = props.editingItem
    ? `edit-${props.editingItem.item_id}`
    : "create-new";
  return <MitraFoodFormModalContent key={modalKey} {...props} />;
}

function MitraFoodFormModalContent({
  editingItem,
  categories,
  onClose,
  onSuccess,
}: MitraFoodFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [categoryId, setCategoryId] = useState(
    () => editingItem?.category_id ?? categories[0]?.category_id ?? 1
  );
  const [itemName, setItemName] = useState(() => editingItem?.item_name ?? "");
  const [description, setDescription] = useState(
    () => editingItem?.description ?? ""
  );
  const [originalPrice, setOriginalPrice] = useState(
    () => editingItem?.original_price ?? 35000
  );
  const [discountPercent, setDiscountPercent] = useState(
    () => editingItem?.discount_percent ?? 45
  );
  const [stockQuantity, setStockQuantity] = useState(
    () => editingItem?.stock_quantity ?? 6
  );
  const [pickupStart, setPickupStart] = useState(
    () => editingItem?.pickup_start?.slice(0, 5) ?? "18:00"
  );
  const [pickupEnd, setPickupEnd] = useState(
    () => editingItem?.pickup_end?.slice(0, 5) ?? "20:30"
  );

  // Photo upload & real-time preview state
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(() =>
    editingItem ? resolveMenuImage(editingItem.image_url) : null
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitPhase, setSubmitPhase] = useState<
    "idle" | "uploading" | "saving"
  >("idle");
  const [localError, setLocalError] = useState<string | null>(null);

  // Revoke object URL on unmount or replacement
  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  async function applyFile(file: File | null | undefined) {
    if (!file) return;
    setLocalError(null);

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const validType =
      ALLOWED_TYPES.has(file.type.toLowerCase()) ||
      ["jpg", "jpeg", "png", "webp"].includes(ext);

    if (!validType) {
      setLocalError(
        "Format foto tidak didukung. Gunakan file .jpg, .jpeg, .png, atau .webp."
      );
      return;
    }

    if (file.size > MAX_INPUT_BYTES) {
      setLocalError("Ukuran foto melebihi batas maksimal 5MB.");
      return;
    }

    setCompressing(true);
    try {
      const optimized = await compressImageForUpload(file);
      if (optimized.size > 2 * 1024 * 1024) {
        setLocalError(
          "Ukuran gambar masih melebihi 2MB setelah kompresi. Pilih foto beresolusi lebih kecil."
        );
        return;
      }
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
      const nextUrl = URL.createObjectURL(optimized);
      setSelectedFile(optimized);
      setLocalPreviewUrl(nextUrl);
    } catch {
      setLocalError("Gagal memproses gambar. Pastikan file gambar valid.");
    } finally {
      setCompressing(false);
    }
  }

  function handleClearPhoto() {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    setSelectedFile(null);
    setLocalPreviewUrl(null);
    setExistingImageUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    void applyFile(dropped);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalError(null);
    setSubmitting(true);

    try {
      let finalImageUrl: string | null = existingImageUrl;

      // 1. Konversi foto terkompresi menjadi Base64 Data URL via POST /api/mitra/upload
      if (selectedFile) {
        setSubmitPhase("uploading");
        const fd = new FormData();
        fd.append("file", selectedFile);

        const uploadRes = await fetch("/api/mitra/upload", {
          method: "POST",
          body: fd,
        });
        const uploadData = (await uploadRes.json()) as {
          ok?: boolean;
          imageUrl?: string;
          error?: string;
          detail?: string;
        };

        if (!uploadRes.ok || !uploadData.ok || !uploadData.imageUrl) {
          setLocalError(
            uploadData.detail
              ? `${uploadData.error ?? "Gagal memproses foto."} (${uploadData.detail})`
              : uploadData.error ?? "Gagal mengunggah foto makanan."
          );
          return;
        }
        finalImageUrl = uploadData.imageUrl;
      }

      // 2. Simpan menu (beserta image_url Base64 Data URL) ke PostgreSQL
      setSubmitPhase("saving");
      const url = editingItem
        ? `/api/mitra/listings/${editingItem.item_id}`
        : "/api/mitra/listings";
      const method = editingItem ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: categoryId,
          item_name: itemName,
          description,
          original_price: originalPrice,
          discount_percent: discountPercent,
          stock_quantity: stockQuantity,
          pickup_start: pickupStart,
          pickup_end: pickupEnd,
          image_url: finalImageUrl,
          resubmit: editingItem?.approval_status === "rejected",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setLocalError(data.error ?? "Gagal menyimpan menu.");
        return;
      }

      onSuccess(
        data.message ??
          (editingItem
            ? "Menu berhasil diperbarui."
            : "Menu berhasil diajukan dan masuk antrean verifikasi Admin.")
      );
      onClose();
    } catch {
      setLocalError("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
      setSubmitPhase("idle");
    }
  }

  const activePreviewImage = localPreviewUrl ?? existingImageUrl;
  const previewPrice = calculateDiscountedPrice(originalPrice, discountPercent);
  const previewCategoryName =
    categories.find((c) => c.category_id === Number(categoryId))
      ?.category_name ?? "Surplus Menu";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-forest">
              {editingItem ? "Edit Menu Surplus" : "Upload New Food"}
            </h2>
            <p className="text-xs text-ink-muted">
              {editingItem
                ? "Perbarui foto, harga, diskon, jam pickup, atau stok menu."
                : "Menu baru otomatis tersimpan di PostgreSQL (status Pending Admin)."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-full p-1.5 text-ink-muted hover:bg-neutral-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {localError && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-danger-soft px-4 py-2.5 text-xs font-semibold text-danger-ink">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{localError}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* LEFT FORM FIELDS */}
          <div className="space-y-4 lg:col-span-7">
            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Food Name *
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Contoh: Double Truffle Burger"
                className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:bg-white focus:outline-none"
              />
            </div>

            {/* DRAG & DROP / CLICK PHOTO UPLOADER */}
            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Food Photo (JPG, PNG, WEBP · Max 5MB, otomatis terkompresi)
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(e) => void applyFile(e.target.files?.[0])}
                className="hidden"
              />

              {activePreviewImage ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`mt-1.5 flex items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                    isDragging
                      ? "border-forest bg-[#EEF2EB]/70"
                      : "border-neutral-300 bg-[#FAFAF7]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activePreviewImage}
                      alt="Preview thumbnail"
                      className="h-14 w-14 shrink-0 rounded-xl border border-neutral-200 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">
                        {selectedFile
                          ? selectedFile.name
                          : getExistingImageLabel(existingImageUrl)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {compressing
                          ? "Mengompresi gambar..."
                          : selectedFile
                            ? `${formatFileSize(selectedFile.size)} · Siap disimpan`
                            : "Foto tersimpan di database"}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={compressing}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-full border border-forest/50 bg-white px-3 py-1.5 text-[11px] font-bold text-forest hover:bg-forest-soft transition cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Ganti Foto
                    </button>
                    <button
                      type="button"
                      disabled={compressing}
                      onClick={handleClearPhoto}
                      aria-label="Hapus Foto"
                      title="Hapus Foto"
                      className="inline-flex items-center gap-1 rounded-full border border-danger-ink/30 bg-white px-2.5 py-1.5 text-[11px] font-bold text-danger-ink hover:bg-danger-soft transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition ${
                    isDragging
                      ? "border-forest bg-[#EEF2EB]/70"
                      : "border-neutral-300 bg-[#FAFAF7] hover:border-forest/60 hover:bg-[#F5F7F2]"
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEF2EB] text-forest">
                    {isDragging ? (
                      <UploadCloud className="h-5 w-5" />
                    ) : (
                      <ImagePlus className="h-5 w-5" />
                    )}
                  </span>
                  <p className="mt-2 text-xs font-bold text-ink">
                    {compressing
                      ? "Mengompresi foto..."
                      : "Klik untuk pilih foto atau tarik & lepas di sini"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    Format .jpg, .jpeg, .png, .webp · Maksimal 5MB
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Category *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:bg-white focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {c.category_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan rasa, porsi, atau kesegaran makanan..."
                className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-ink">
                  Harga Asli *
                </label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-ink">
                  Diskon (%) *
                </label>
                <input
                  type="number"
                  min={0}
                  max={95}
                  required
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-ink">
                  Stok *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-ink">
                  Pickup Start
                </label>
                <input
                  type="time"
                  value={pickupStart}
                  onChange={(e) => setPickupStart(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-ink">
                  Pickup End
                </label>
                <input
                  type="time"
                  value={pickupEnd}
                  onChange={(e) => setPickupEnd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* RIGHT REAL-TIME LIVE LISTING PREVIEW */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#F2EFE5] p-4 lg:col-span-5">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-forest">
                Live Listing Preview
              </span>

              <div className="mt-3 overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-sm">
                {/* Real-time Photo Area + Discount Badge */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-cream-muted">
                  {activePreviewImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activePreviewImage}
                      alt={itemName || "Preview foto menu"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center text-forest/55">
                      <UtensilsCrossed className="h-7 w-7" />
                      <span className="mt-1.5 text-[11px] font-semibold">
                        Foto makanan akan tampil di sini
                      </span>
                    </div>
                  )}

                  <span className="absolute top-3 right-3 rounded-full bg-[#F7DE6F] px-2.5 py-0.5 text-[10px] font-extrabold text-[#5B4812] shadow-xs">
                    {discountPercent}% OFF
                  </span>
                </div>

                {/* Live Metadata */}
                <div className="p-4">
                  <p className="text-[11px] font-semibold text-forest">
                    {previewCategoryName}
                  </p>
                  <p className="mt-0.5 font-heading text-base font-bold text-ink line-clamp-1">
                    {itemName || "Nama Menu Surplus"}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted line-clamp-2">
                    {description || "Deskripsi singkat menu surplus..."}
                  </p>
                  <div className="mt-3.5 flex items-end justify-between border-t border-neutral-100 pt-3">
                    <div>
                      <p className="text-[10px] text-neutral-400 line-through">
                        {formatRupiah(originalPrice)}
                      </p>
                      <p className="font-heading text-lg font-extrabold text-forest">
                        {formatRupiah(previewPrice)}
                      </p>
                    </div>
                    <div className="text-right text-[10.5px] text-ink-muted">
                      <p className="font-bold text-ink">
                        {stockQuantity} porsi
                      </p>
                      <p className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-terracotta" />
                        {pickupStart} - {pickupEnd}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting || compressing}
                onClick={onClose}
                className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-neutral-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting || compressing}
                className="rounded-full bg-[#24441F] px-5 py-2 text-xs font-bold text-white hover:bg-forest-hover disabled:opacity-60 cursor-pointer"
              >
                {compressing
                  ? "Mengompresi..."
                  : submitPhase === "uploading"
                    ? "Memproses foto..."
                    : submitPhase === "saving"
                      ? "Menyimpan..."
                      : editingItem
                        ? "Simpan Perubahan"
                        : "Ajukan Menu"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
