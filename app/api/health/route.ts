import { NextResponse, connection } from "next/server";
import { checkDatabaseConnection, query } from "@/lib/db";

interface TableCountRow {
  tabel: string;
  jumlah: string;
}

export async function GET() {
  await connection();
  try {
    const dbStatus = await checkDatabaseConnection();
    const countsRes = await query<TableCountRow>(`
      SELECT 'users' AS tabel, COUNT(*) AS jumlah FROM users
      UNION ALL SELECT 'mitra', COUNT(*) FROM mitra
      UNION ALL SELECT 'categories', COUNT(*) FROM categories
      UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items
      UNION ALL SELECT 'favorites', COUNT(*) FROM favorites
      UNION ALL SELECT 'cart_items', COUNT(*) FROM cart_items
      UNION ALL SELECT 'orders', COUNT(*) FROM orders
      UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
      UNION ALL SELECT 'order_status_history', COUNT(*) FROM order_status_history
      UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
      UNION ALL SELECT 'messages', COUNT(*) FROM messages
      UNION ALL SELECT 'support_tickets', COUNT(*) FROM support_tickets
    `);

    const tables: Record<string, number> = {};
    for (const row of countsRes.rows) {
      tables[row.tabel] = Number(row.jumlah);
    }

    return NextResponse.json({
      ok: true,
      database: dbStatus.database,
      serverTime: dbStatus.serverTime,
      tableCount: Object.keys(tables).length,
      tables,
    });
  } catch (error) {
    console.error("[GET /api/health] Database connection error:", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Gagal terhubung ke database PostgreSQL.",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
