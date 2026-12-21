import { NextResponse, connection, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET(request: NextRequest) {
  await connection();
  const auth = await requireRole(["admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const status = request.nextUrl.searchParams.get("status") || "all";
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status === "open" || status === "in_progress" || status === "resolved") {
      params.push(status);
      conditions.push(`st.status = $${params.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const ticketsRes = await query(
      `SELECT st.ticket_id, st.ticket_code, st.user_id, st.order_id,
              st.category, st.subject, st.description, st.priority,
              st.status, st.created_at,
              u.full_name AS sender_name, u.username AS sender_username,
              u.role AS sender_role, u.email AS sender_email,
              u.phone_number AS sender_phone,
              o.tracking_code, o.status AS order_status,
              o.total_price AS order_total, mt.business_name AS order_mitra
       FROM support_tickets st
       JOIN users u ON u.user_id = st.user_id
       LEFT JOIN orders o ON o.order_id = st.order_id
       LEFT JOIN mitra mt ON mt.mitra_id = o.mitra_id
       ${whereClause}
       ORDER BY CASE WHEN st.status = 'resolved' THEN 2 ELSE 0 END,
                CASE WHEN st.priority = 'urgent' THEN 0 ELSE 1 END,
                st.created_at DESC`,
      params
    );

    const userIds = Array.from(
      new Set(ticketsRes.rows.map((r) => r.user_id as number))
    );
    const messagesByUser = new Map<number, unknown[]>();

    if (userIds.length > 0) {
      const msgRes = await query(
        `SELECT msg.message_id, msg.sender_id, msg.receiver_id, msg.order_id,
                msg.message_text, msg.sent_at,
                s.full_name AS sender_name, s.role AS sender_role
         FROM messages msg
         JOIN users s ON s.user_id = msg.sender_id
         WHERE (msg.sender_id = $1 AND msg.receiver_id = ANY($2::int[]))
            OR (msg.receiver_id = $1 AND msg.sender_id = ANY($2::int[]))
         ORDER BY msg.sent_at ASC`,
        [auth.user.user_id, userIds]
      );

      for (const m of msgRes.rows) {
        const peerId =
          m.sender_id === auth.user.user_id
            ? (m.receiver_id as number)
            : (m.sender_id as number);
        const arr = messagesByUser.get(peerId) ?? [];
        arr.push(m);
        messagesByUser.set(peerId, arr);
      }
    }

    const tickets = ticketsRes.rows.map((t) => ({
      ...t,
      order_total: t.order_total !== null ? Number(t.order_total) : null,
      mediation_messages: messagesByUser.get(t.user_id as number) ?? [],
    }));

    return NextResponse.json({ ok: true, tickets });
  } catch (error) {
    console.error("[GET /api/admin/tickets] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat tiket mediasi." },
      { status: 500 }
    );
  }
}
