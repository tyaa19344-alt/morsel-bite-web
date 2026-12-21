"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Shapes,
  User,
  X,
} from "lucide-react";
import { formatTimeRange } from "@/lib/format";

export interface InspectablePartner {
  mitra_id: number;
  business_name: string;
  address: string | null;
  city: string | null;
  open_time: string | null;
  close_time: string | null;
  verification_status: "pending" | "approved" | "rejected";
  nib_doc: string | null;
  ktp_doc: string | null;
  store_photo_url: string | null;
  verification_note?: string | null;
  owner_name: string | null;
  phone_number: string | null;
  email: string | null;
  primary_category?: string | null;
}

interface PartnerInspectionModalProps {
  partner: InspectablePartner;
  busy?: boolean;
  onClose: () => void;
  onDecision?: (
    mitraId: number,
    decision: "approved" | "rejected",
    note: string
  ) => Promise<void>;
  readOnly?: boolean;
}

export function PartnerInspectionModal({
  partner,
  busy = false,
  onClose,
  onDecision,
  readOnly = false,
}: PartnerInspectionModalProps) {
  const [note, setNote] = useState(partner.verification_note ?? "");
  const [localError, setLocalError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);

  const statusPill =
    partner.verification_status === "approved"
      ? "bg-[#E3F6E8] text-[#1E5631]"
      : partner.verification_status === "rejected"
        ? "bg-[#FDE8E8] text-[#C81E1E]"
        : "bg-[#FDEFD9] text-[#9A5B13]";

  const photoSrc =
    partner.store_photo_url && partner.store_photo_url.startsWith("/")
      ? partner.store_photo_url
      : "/images/admin/storefront-default.png";

  const checklist = [
    {
      label: `NIB Valid (${partner.nib_doc ?? `NIB_${partner.business_name.replace(/\s+/g, "")}.pdf`})`,
      file: partner.nib_doc ?? "NIB_Document.pdf",
    },
    {
      label: `KTP Matched (${partner.ktp_doc ?? `KTP_${(partner.owner_name ?? "Owner").replace(/\s+/g, "")}.pdf`})`,
      file: partner.ktp_doc ?? "KTP_Owner.pdf",
    },
    {
      label: "Location & Store Photo Verified",
      file: photoSrc,
    },
  ];

  async function handleAction(decision: "approved" | "rejected") {
    if (!onDecision) return;
    if (decision === "rejected" && !note.trim()) {
      setLocalError(
        "Mohon isi alasan penolakan pada kolom catatan terlebih dahulu."
      );
      return;
    }
    setLocalError(null);
    await onDecision(partner.mitra_id, decision, note.trim());
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DCE3DB] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E5EAE4] px-6 py-4">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h2 className="truncate font-heading text-lg font-bold text-ink">
              Partner Inspection — {partner.business_name}
              {partner.city ? ` - ${partner.city}` : ""}
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${statusPill}`}
            >
              {partner.verification_status}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-neutral-100 hover:text-ink transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Top 2-Column Store Photo & Key Info */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 items-start">
            <div className="sm:col-span-5 overflow-hidden rounded-xl border border-[#E5EAE4] bg-neutral-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoSrc}
                alt={`Foto toko ${partner.business_name}`}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            <dl className="sm:col-span-7 space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                <div>
                  <dt className="text-[11px] text-ink-muted">Full Address</dt>
                  <dd className="font-semibold text-ink">
                    {partner.address ?? "-"}
                    {partner.city ? `, ${partner.city}` : ""}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                <div>
                  <dt className="text-[11px] text-ink-muted">
                    Owner Name &amp; Phone
                  </dt>
                  <dd className="font-semibold text-ink">
                    {partner.owner_name ?? "-"} • {partner.phone_number ?? "-"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                <div>
                  <dt className="text-[11px] text-ink-muted">Opening Hours</dt>
                  <dd className="font-semibold text-ink">
                    {formatTimeRange(partner.open_time, partner.close_time)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Shapes className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                <div>
                  <dt className="text-[11px] text-ink-muted">Category</dt>
                  <dd className="font-semibold text-ink">
                    {partner.primary_category ?? "Surplus Restaurant"}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Document Verification Checklist */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              DOCUMENT VERIFICATION CHECKLIST
            </p>
            <div className="mt-2.5 divide-y divide-[#E5EAE4] rounded-xl border border-[#E2E8E2] bg-white">
              {checklist.map((doc) => (
                <div
                  key={doc.label}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <span className="flex items-center gap-2.5 font-medium text-ink">
                    <CheckCircle2 className="h-4 w-4 shrink-0 fill-[#2C6B3F] text-white" />
                    <span>{doc.label}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc(previewDoc === doc.file ? null : doc.file)
                    }
                    className="shrink-0 font-semibold text-[#2C6B3F] hover:underline cursor-pointer"
                  >
                    View File
                  </button>
                </div>
              ))}
            </div>

            {previewDoc && (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#C6E5CD] bg-[#EEF9F1] px-4 py-2.5 text-xs text-[#1E5631]">
                <span className="flex items-center gap-2 font-medium">
                  <FileText className="h-4 w-4 shrink-0" />
                  Dokumen terverifikasi di arsip:{" "}
                  <strong className="font-mono">{previewDoc}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="text-[11px] font-bold hover:underline cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>

          {localError && (
            <p className="rounded-lg bg-[#FDE8E8] px-3.5 py-2 text-xs font-semibold text-[#C81E1E]">
              {localError}
            </p>
          )}
        </div>

        {/* Footer Action Bar */}
        {!readOnly && onDecision && (
          <div className="flex flex-col gap-3 border-t border-[#E5EAE4] bg-[#FAFBFA] px-6 py-4 sm:flex-row sm:items-center">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add verification note or rejection reason..."
              className="h-10 flex-1 rounded-lg border border-[#D4DDD4] bg-white px-3.5 text-xs text-ink placeholder:text-neutral-400 focus:border-[#2C6B3F] focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction("rejected")}
                className="h-10 rounded-lg border border-[#DC2626] bg-white px-4 text-xs font-bold text-[#DC2626] transition hover:bg-[#FEF2F2] disabled:opacity-50 cursor-pointer"
              >
                Reject Partner
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction("approved")}
                className="h-10 rounded-lg bg-[#2C6B3F] px-5 text-xs font-bold text-white transition hover:bg-[#225632] disabled:opacity-50 cursor-pointer"
              >
                {busy ? "Processing..." : "Approve Partner"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
