import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { withTransaction } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/tickets/[ticketId]">
) {
  const auth = await requireRole(["admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { ticketId } = await ctx.params;
    const id = Number(ticketId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID tiket tidak valid." }, { status: 400 });
    }

    const body = (await request.json()) as {
      status?: "open" | "in_progress" | "resolved";
      priority?: "normal" | "urgent";
      replyMessage?: string;
    };

    const result = await withTransaction(async (client) => {
      const existing = await client.query<{
        ticket_id: number;
        user_id: number;
        order_id: number | null;
        status: string;
        priority: string;
      }>(
        "SELECT ticket_id, user_id, order_id, status, priority FROM support_tickets WHERE ticket_id = $1 FOR UPDATE",
        [id]
      );

      const ticket = existing.rows[0];
      if (!ticket) throw new Error("NOT_FOUND");

      const nextStatus =
        body.status === "open" ||
        body.status === "in_progress" ||
        body.status === "resolved"
          ? body.status
          : ticket.status;
      const nextPriority =
        body.priority === "normal" || body.priority === "urgent"
          ? body.priority
          : ticket.priority;

      const updated = await client.query(
        `UPDATE support_tickets
         SET status = $1, priority = $2
         WHERE ticket_id = $3
         RETURNING ticket_id, ticket_code, status, priority`,
        [nextStatus, nextPriority, id]
      );

      const replyText = (body.replyMessage ?? "").trim();
      if (replyText && ticket.user_id !== auth.user.user_id) {
        await client.query(
          `INSERT INTO messages (sender_id, receiver_id, order_id, message_text, is_read)
           VALUES ($1, $2, $3, $4, FALSE)`,
          [auth.user.user_id, ticket.user_id, ticket.order_id, replyText]
        );
      }

      return updated.rows[0];
    });

    return NextResponse.json({ ok: true, ticket: result });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Tiket tidak ditemukan." }, { status: 404 });
    }
    console.error("[PATCH /api/admin/tickets/[ticketId]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui tiket mediasi." },
      { status: 500 }
    );
  }
}
