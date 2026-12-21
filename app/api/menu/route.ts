import { NextResponse, connection, type NextRequest } from "next/server";
import { query } from "@/lib/db";

interface MenuQueryRow {
  item_id: number;
  category_id: number;
  category_name: string;
  item_name: string;
  description: string | null;
  mitra_id: number;
  business_name: string;
  address: string | null;
  city: string | null;
  free_delivery: boolean;
  open_time: string | null;
  close_time: string | null;
  original_price: string;
  discount_percent: number;
  discounted_price: string;
  rating: string;
  review_count: string;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
  distance_km: string | null;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const sp = request.nextUrl.searchParams;
    const category = sp.get("category")?.trim() || "";
    const q = sp.get("q")?.trim() || "";
    const freeDelivery = sp.get("freeDelivery") === "true";
    const closingSoon = sp.get("closingSoon") === "true";
    const minDiscount = Number(sp.get("minDiscount") || 0);
    const mitraId = sp.get("mitraId") ? Number(sp.get("mitraId")) : null;
    const sort = sp.get("sort") || "discount";
    // Default user coordinate: Malang city center (-7.9666, 112.6326) as in morsel_bite.sql C5
    const lat = Number(sp.get("lat") || -7.9666);
    const lng = Number(sp.get("lng") || 112.6326);

    const conditions: string[] = [
      "m.approval_status = 'approved'",
      "m.is_available = TRUE",
      "m.stock_quantity > 0",
      "mt.verification_status = 'approved'",
    ];
    const params: unknown[] = [lat, lng];

    if (category && category !== "all") {
      if (/^\d+$/.test(category)) {
        params.push(Number(category));
        conditions.push(`c.category_id = $${params.length}`);
      } else {
        params.push(category);
        conditions.push(`LOWER(c.category_name) = LOWER($${params.length})`);
      }
    }

    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      conditions.push(
        `(m.item_name ILIKE $${idx} OR COALESCE(m.description, '') ILIKE $${idx} OR mt.business_name ILIKE $${idx} OR c.category_name ILIKE $${idx})`
      );
    }

    if (freeDelivery) {
      conditions.push("mt.free_delivery = TRUE");
    }

    if (closingSoon) {
      conditions.push("m.pickup_end IS NOT NULL AND m.pickup_end <= '19:30'::time");
    }

    if (Number.isFinite(minDiscount) && minDiscount > 0) {
      params.push(minDiscount);
      conditions.push(`m.discount_percent >= $${params.length}`);
    }

    if (mitraId && Number.isFinite(mitraId)) {
      params.push(mitraId);
      conditions.push(`m.mitra_id = $${params.length}`);
    }

    let orderBy = "m.discount_percent DESC, m.item_id ASC";
    if (closingSoon || sort === "closing_soon") {
      orderBy = "m.pickup_end ASC NULLS LAST, m.stock_quantity ASC, m.item_id ASC";
    } else if (sort === "price_asc") {
      orderBy = "discounted_price ASC, m.item_id ASC";
    } else if (sort === "rating") {
      orderBy = "rating DESC, review_count DESC, m.discount_percent DESC";
    } else if (sort === "nearest") {
      orderBy = "distance_km ASC NULLS LAST, m.discount_percent DESC";
    }

    const sql = `
      SELECT m.item_id,
             c.category_id,
             c.category_name,
             m.item_name,
             m.description,
             mt.mitra_id,
             mt.business_name,
             mt.address,
             mt.city,
             mt.free_delivery,
             mt.open_time::text AS open_time,
             mt.close_time::text AS close_time,
             m.original_price,
             m.discount_percent,
             ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS discounted_price,
             COALESCE(ROUND(AVG(r.rating), 1), 0) AS rating,
             COUNT(r.review_id) AS review_count,
             m.stock_quantity,
             m.pickup_start::text AS pickup_start,
             m.pickup_end::text AS pickup_end,
             m.image_url,
             CASE
               WHEN mt.latitude IS NOT NULL AND mt.longitude IS NOT NULL THEN
                 ROUND((6371 * ACOS(LEAST(1.0,
                   COS(RADIANS($1)) * COS(RADIANS(mt.latitude))
                   * COS(RADIANS(mt.longitude) - RADIANS($2))
                   + SIN(RADIANS($1)) * SIN(RADIANS(mt.latitude))
                 )))::NUMERIC, 2)
               ELSE NULL
             END AS distance_km
      FROM menu_items m
      JOIN categories c ON c.category_id = m.category_id
      JOIN mitra mt ON mt.mitra_id = m.mitra_id
      LEFT JOIN reviews r ON r.item_id = m.item_id
      WHERE ${conditions.join(" AND ")}
      GROUP BY m.item_id, c.category_id, c.category_name, mt.mitra_id,
               mt.business_name, mt.address, mt.city, mt.free_delivery,
               mt.open_time, mt.close_time, mt.latitude, mt.longitude
      ORDER BY ${orderBy}
    `;

    const res = await query<MenuQueryRow>(sql, params);

    return NextResponse.json({
      ok: true,
      items: res.rows.map((r) => ({
        item_id: r.item_id,
        category_id: r.category_id,
        category_name: r.category_name,
        item_name: r.item_name,
        description: r.description,
        mitra_id: r.mitra_id,
        business_name: r.business_name,
        address: r.address,
        city: r.city,
        free_delivery: r.free_delivery,
        open_time: r.open_time,
        close_time: r.close_time,
        original_price: Number(r.original_price),
        discount_percent: r.discount_percent,
        discounted_price: Number(r.discounted_price),
        rating: Number(r.rating),
        review_count: Number(r.review_count),
        stock_quantity: r.stock_quantity,
        pickup_start: r.pickup_start,
        pickup_end: r.pickup_end,
        image_url: r.image_url,
        distance_km: r.distance_km !== null ? Number(r.distance_km) : null,
      })),
    });
  } catch (error) {
    console.error("[GET /api/menu] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memuat katalog menu." },
      { status: 500 }
    );
  }
}
