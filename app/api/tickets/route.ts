import { NextResponse, connection, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import type { TicketCategory, TicketPriority } from "@/lib/types";

const ALLOWED_CATEGORIES: TicketCategory[] = [
  "order_issue",
  "partner_inquiry",
  "refund_request",
  "verification",
];

export async function GET() {
  await connection();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan login." }, { status: 401 });
    }

    const res = await query(
      `SELECT st.ticket_id, st.ticket_code, st.order_id, o.tracking_code,
              st.category, st.subject, st.description, st.priority,
              st.status, st.created_at
       FROM support_tickets st
       LEFT JOIN orders o ON o.order_id = st.order_id
       WHERE st.user_id = $1
       ORDER BY st.created_at DESC`,
      [user.user_id]
    );

    return NextResponse.json({ ok: true, tickets: res.rows });
  } catch (error) {
    console.error("[GET /api/tickets] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil tiket bantuan." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan login untuk mengirim tiket bantuan." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      orderId?: number | null;
      category?: TicketCategory;
      subject?: string;
      description?: string;
      priority?: TicketPriority;
    };

    const category: TicketCategory = ALLOWED_CATEGORIES.includes(
      body.category as TicketCategory
    )
      ? (body.category as TicketCategory)
      : "order_issue";
    const subject = (body.subject ?? "").trim();
    const description = (body.description ?? "").trim();
    const priority: TicketPriority =
      body.priority === "urgent" ? "urgent" : "normal";
    const orderId = body.orderId ? Number(body.orderId) : null;

    if (!subject || !description) {
      return NextResponse.json(
        { error: "Subjek dan deskripsi kendala wajib diisi." },
        { status: 400 }
      );
    }

    const seq = await query<{ next_id: string }>(
      "SELECT COALESCE(MAX(ticket_id), 0) + 101 AS next_id FROM support_tickets"
    );
    const ticketCode = `MB-${seq.rows[0].next_id}`;

    const res = await query(
      `INSERT INTO support_tickets (
         ticket_code, user_id, order_id, category, subject, description, priority, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'open')
       RETURNING ticket_id, ticket_code, category, subject, priority, status, created_at`,
      [ticketCode, user.user_id, orderId, category, subject, description, priority]
    );

    return NextResponse.json(
      { ok: true, ticket: res.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/tickets] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengirim tiket bantuan." },
      { status: 500 }
    );
  }
}
