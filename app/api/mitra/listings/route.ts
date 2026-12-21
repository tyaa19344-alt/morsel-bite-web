import { NextResponse, connection, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";
import { validateMenuImageUrl } from "@/lib/food-visuals";

export async function GET() {
  await connection();
  const auth = await requireRole(["mitra", "admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const mitra = auth.user.mitra;
  if (!mitra) {
    return NextResponse.json(
      { error: "Akun ini tidak memiliki profil restoran mitra." },
      { status: 400 }
    );
  }

  try {
    const [itemsRes, categoriesRes] = await Promise.all([
      query(
        `SELECT m.item_id, m.category_id, c.category_name, m.item_name,
                m.description, m.original_price, m.discount_percent,
                ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS discounted_price,
                m.stock_quantity, m.pickup_start::text AS pickup_start,
                m.pickup_end::text AS pickup_end, m.image_url, m.is_available,
                m.approval_status, m.rejection_reason, m.created_at,
                COALESCE(ROUND(AVG(r.rating), 1), 0) AS rating,
                COUNT(r.review_id) AS review_count
         FROM menu_items m
         JOIN categories c ON c.category_id = m.category_id
         LEFT JOIN reviews r ON r.item_id = m.item_id
         WHERE m.mitra_id = $1
         GROUP BY m.item_id, c.category_name
         ORDER BY CASE m.approval_status
                    WHEN 'pending' THEN 0
                    WHEN 'approved' THEN 1
                    ELSE 2
                  END, m.created_at DESC`,
        [mitra.mitra_id]
      ),
      query(
        "SELECT category_id, category_name FROM categories ORDER BY category_id"
      ),
    ]);

    return NextResponse.json({
      ok: true,
      mitra,
      categories: categoriesRes.rows,
      items: itemsRes.rows.map((r) => ({
        ...r,
        original_price: Number(r.original_price),
        discounted_price: Number(r.discounted_price),
        rating: Number(r.rating),
        review_count: Number(r.review_count),
      })),
    });
  } catch (error) {
    console.error("[GET /api/mitra/listings] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar menu mitra." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(["mitra"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const mitra = auth.user.mitra;
  if (!mitra) {
    return NextResponse.json(
      { error: "Profil restoran tidak ditemukan." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      category_id?: number;
      item_name?: string;
      description?: string;
      original_price?: number;
      discount_percent?: number;
      stock_quantity?: number;
      pickup_start?: string;
      pickup_end?: string;
      image_url?: string;
    };

    const categoryId = Number(body.category_id);
    const itemName = (body.item_name ?? "").trim();
    const description = (body.description ?? "").trim() || null;
    const originalPrice = Number(body.original_price);
    const discountPercent = Number(body.discount_percent);
    const stockQuantity = Number(body.stock_quantity);
    const pickupStart = (body.pickup_start ?? "").trim() || "17:00";
    const pickupEnd = (body.pickup_end ?? "").trim() || "20:00";
    const validatedImg = validateMenuImageUrl(body.image_url);
    if (!validatedImg.ok) {
      return NextResponse.json({ error: validatedImg.error }, { status: 400 });
    }
    const imageUrl = validatedImg.value;

    if (!itemName || !Number.isInteger(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { error: "Nama menu dan kategori wajib diisi." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(originalPrice) || originalPrice < 1000) {
      return NextResponse.json(
        { error: "Harga asli minimal Rp 1.000." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(discountPercent) ||
      discountPercent < 0 ||
      discountPercent > 100
    ) {
      return NextResponse.json(
        { error: "Diskon harus berupa angka 0–100%." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      return NextResponse.json(
        { error: "Stok tidak boleh negatif." },
        { status: 400 }
      );
    }

    const res = await query(
      `INSERT INTO menu_items (
         mitra_id, category_id, item_name, description, original_price,
         discount_percent, stock_quantity, pickup_start, pickup_end,
         image_url, is_available, approval_status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, 'pending')
       RETURNING item_id, item_name, approval_status`,
      [
        mitra.mitra_id,
        categoryId,
        itemName,
        description,
        originalPrice,
        discountPercent,
        stockQuantity,
        pickupStart,
        pickupEnd,
        imageUrl,
      ]
    );

    return NextResponse.json(
      {
        ok: true,
        item: res.rows[0],
        message: "Menu berhasil diajukan dan masuk antrean verifikasi Admin.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/mitra/listings] Error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan menu baru." },
      { status: 500 }
    );
  }
}
