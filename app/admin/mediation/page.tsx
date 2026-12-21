"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Headphones,
  MessageSquare,
  Send,
  X,
} from "lucide-react";
import { formatDateTime, formatRupiah } from "@/lib/format";

interface MediationMessage {
  message_id: number;
  sender_name: string | null;
  sender_role: string;
  message_text: string;
  sent_at: string;
}

interface TicketRow {
  ticket_id: number;
  ticket_code: string;
  user_id: number;
  order_id: number | null;
  category: string;
  subject: string;
  description: string;
  priority: "normal" | "urgent";
  status: "open" | "in_progress" | "resolved";
  created_at: string;
  sender_name: string | null;
  sender_username: string;
  sender_role: string;
  sender_email: string;
  sender_phone: string | null;
  tracking_code: string | null;
  order_status: string | null;
  order_total: number | null;
  order_mitra: string | null;
  mediation_messages: MediationMessage[];
}

export default function AdminMediationPage() {
  const router = useRouter();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filter, setFilter] = useState<
    "all" | "open" | "in_progress" | "resolved"
  >("all");
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/tickets?status=${filter}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        tickets?: TicketRow[];
        error?: string;
      };
      if (data.ok) {
        const list = data.tickets ?? [];
        setTickets(list);
        setSelectedId((prev) =>
          prev && list.some((t) => t.ticket_id === prev)
            ? prev
            : list[0]?.ticket_id ?? null
        );
      } else {
        setError(data.error ?? "Gagal memuat tiket mediasi.");
      }
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadTickets();
    });
    return () => {
      active = false;
    };
  }, [loadTickets]);

  const activeTicket =
    tickets.find((t) => t.ticket_id === selectedId) ?? tickets[0] ?? null;

  async function updateTicket(
    ticketId: number,
    patch: {
      status?: "open" | "in_progress" | "resolved";
      priority?: "normal" | "urgent";
      replyMessage?: string;
    },
    msg: string
  ) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal memperbarui tiket.");
        return;
      }
      setReplyText("");
      setNotice(msg);
      await loadTickets();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-2xl font-extrabold text-ink">
          Support &amp; Mediation Center
        </h2>
        <p className="mt-0.5 text-xs sm:text-sm text-ink-muted">
          Handle urgent customer &amp; partner disputes with direct message
          mediation
        </p>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#2C6B3F] px-4 py-3 text-xs font-semibold text-white">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-1 hover:bg-white/15 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FDE8E8] px-4 py-3 text-xs font-semibold text-[#C81E1E]">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded p-1 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["all", "open", "in_progress", "resolved"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`h-9 rounded-lg px-4 text-xs font-bold capitalize transition cursor-pointer ${
              filter === s
                ? "bg-[#2C6B3F] text-white"
                : "border border-[#DCE3DB] bg-white text-ink hover:border-[#2C6B3F]"
            }`}
          >
            {s.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#E2E8E2] bg-white p-10 text-center text-sm text-ink-muted">
          Memuat tiket mediasi dari PostgreSQL...
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8E2] bg-white p-12 text-center">
          <Headphones className="mx-auto h-10 w-10 text-[#2C6B3F]/40" />
          <p className="mt-2 font-heading text-base font-bold text-ink">
            Tidak ada tiket pada filter ini
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Ticket Queue */}
          <div className="space-y-3 lg:col-span-5">
            {tickets.map((tk) => {
              const selected = activeTicket?.ticket_id === tk.ticket_id;
              return (
                <button
                  key={tk.ticket_id}
                  type="button"
                  onClick={() => setSelectedId(tk.ticket_id)}
                  className={`w-full rounded-2xl border p-4 text-left transition cursor-pointer ${
                    selected
                      ? "border-[#2C6B3F] bg-white ring-2 ring-[#2C6B3F]/15"
                      : "border-[#E2E8E2] bg-white hover:border-[#2C6B3F]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-extrabold text-ink">
                      #{tk.ticket_code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                          tk.priority === "urgent"
                            ? "bg-[#FDE8E8] text-[#C81E1E]"
                            : "bg-neutral-100 text-ink-muted"
                        }`}
                      >
                        {tk.priority}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                          tk.status === "resolved"
                            ? "bg-[#E3F6E8] text-[#1E5631]"
                            : tk.status === "in_progress"
                              ? "bg-[#FDEFD9] text-[#9A5B13]"
                              : "bg-[#FDE8E8] text-[#C81E1E]"
                        }`}
                      >
                        {tk.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 font-heading text-sm font-bold text-ink">
                    {tk.subject}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                    {tk.description}
                  </p>
                  <p className="mt-2 text-[11px] text-ink-muted">
                    {tk.sender_name ?? tk.sender_username} ({tk.sender_role}) ·{" "}
                    {formatDateTime(tk.created_at)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Mediation Workspace */}
          {activeTicket && (
            <section className="rounded-2xl border border-[#E2E8E2] bg-white p-6 lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5EAE4] pb-4">
                <div>
                  <span className="font-mono text-xs font-bold text-[#2C6B3F]">
                    #{activeTicket.ticket_code} ·{" "}
                    {activeTicket.category.replace("_", " ").toUpperCase()}
                  </span>
                  <h3 className="mt-1 font-heading text-lg font-extrabold text-ink">
                    {activeTicket.subject}
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    From: <strong>{activeTicket.sender_name}</strong> (
                    {activeTicket.sender_role}) · {activeTicket.sender_email} ·{" "}
                    {activeTicket.sender_phone ?? "-"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(["open", "in_progress", "resolved"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={saving || activeTicket.status === st}
                      onClick={() =>
                        updateTicket(
                          activeTicket.ticket_id,
                          { status: st },
                          `Status tiket #${activeTicket.ticket_code} diubah ke ${st}.`
                        )
                      }
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-bold capitalize transition cursor-pointer ${
                        activeTicket.status === st
                          ? "bg-[#2C6B3F] text-white"
                          : "border border-[#DCE3DB] bg-white text-ink hover:border-[#2C6B3F]"
                      }`}
                    >
                      {st.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#F9FAF8] border border-[#E5EAE4] p-4 text-xs leading-relaxed text-ink">
                <p className="mb-1 text-[10px] font-bold uppercase text-ink-muted">
                  Report Description
                </p>
                {activeTicket.description}
              </div>

              {activeTicket.tracking_code && (
                <div className="rounded-xl border border-[#C6E5CD] bg-[#EEF9F1] p-4 text-xs">
                  <p className="font-bold text-[#1E5631]">
                    Linked Order: #{activeTicket.tracking_code}
                  </p>
                  <p className="mt-0.5 text-ink-muted">
                    Restaurant: <strong>{activeTicket.order_mitra}</strong> ·
                    Status: <strong>{activeTicket.order_status}</strong> ·
                    Total:{" "}
                    <strong>
                      {formatRupiah(activeTicket.order_total ?? 0)}
                    </strong>
                  </p>
                </div>
              )}

              <div>
                <h4 className="flex items-center gap-1.5 font-heading text-sm font-bold text-ink">
                  <MessageSquare className="h-4 w-4 text-[#2C6B3F]" />
                  Mediation Thread ({activeTicket.mediation_messages.length})
                </h4>
                <div className="mt-2.5 max-h-52 space-y-2 overflow-y-auto rounded-xl border border-[#E5EAE4] bg-[#F9FAF8] p-3">
                  {activeTicket.mediation_messages.length === 0 ? (
                    <p className="py-5 text-center text-xs text-ink-muted">
                      Belum ada balasan admin pada tiket ini.
                    </p>
                  ) : (
                    activeTicket.mediation_messages.map((m) => (
                      <div
                        key={m.message_id}
                        className="rounded-lg border border-[#E5EAE4] bg-white p-3 text-xs"
                      >
                        <div className="flex justify-between text-[11px]">
                          <span className="font-bold text-[#1E5631]">
                            {m.sender_name} ({m.sender_role})
                          </span>
                          <span className="text-ink-muted">
                            {formatDateTime(m.sent_at)}
                          </span>
                        </div>
                        <p className="mt-1 text-ink">{m.message_text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!replyText.trim()) return;
                  updateTicket(
                    activeTicket.ticket_id,
                    {
                      status:
                        activeTicket.status === "open"
                          ? "in_progress"
                          : activeTicket.status,
                      replyMessage: replyText,
                    },
                    `Balasan mediasi terkirim ke ${activeTicket.sender_name}.`
                  );
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write mediation reply..."
                  className="h-10 flex-1 rounded-lg border border-[#D4DDD4] bg-white px-3.5 text-xs text-ink focus:border-[#2C6B3F] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={saving || !replyText.trim()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2C6B3F] px-4 text-xs font-bold text-white hover:bg-[#225632] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send Reply
                </button>
              </form>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
