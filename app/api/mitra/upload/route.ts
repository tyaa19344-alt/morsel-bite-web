import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";

// Batas aman untuk payload Base64 Data URL di PostgreSQL & Vercel Serverless (limit body 4.5MB)
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2MB

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

interface DetectedImage {
  ext: "jpg" | "png" | "webp";
  mime: "image/jpeg" | "image/png" | "image/webp";
}

function detectImageFromSignature(buf: Buffer): DetectedImage | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { ext: "png", mime: "image/png" };
  }
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(["mitra", "admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const formData = await request.formData();
    const rawFile = formData.get("file");

    if (!(rawFile instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan dalam permintaan." },
        { status: 400 }
      );
    }

    if (rawFile.size <= 0) {
      return NextResponse.json(
        { error: "File gambar kosong." },
        { status: 400 }
      );
    }

    if (rawFile.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          error:
            "Ukuran gambar melebihi batas maksimal 2MB setelah kompresi. Gunakan gambar lebih kecil.",
        },
        { status: 400 }
      );
    }

    const origExt = rawFile.name.split(".").pop()?.toLowerCase() ?? "";
    const mimeOk = ALLOWED_MIME_TYPES.has(rawFile.type.toLowerCase());
    const extOk = ALLOWED_EXTENSIONS.has(origExt);

    if (!mimeOk && !extOk) {
      return NextResponse.json(
        { error: "Format foto harus .jpg, .jpeg, .png, atau .webp." },
        { status: 400 }
      );
    }

    const arrayBuffer = await rawFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const detected = detectImageFromSignature(buffer);
    if (!detected) {
      return NextResponse.json(
        {
          error:
            "Isi file tidak cocok dengan format gambar JPG, PNG, atau WEBP yang valid.",
        },
        { status: 400 }
      );
    }

    // Konversi langsung ke Base64 Data URL (aman untuk filesystem read-only Vercel)
    const base64 = buffer.toString("base64");
    const imageUrl = `data:${detected.mime};base64,${base64}`;

    return NextResponse.json(
      {
        ok: true,
        imageUrl,
        mimeType: detected.mime,
        size: buffer.length,
        storage: "base64-data-url",
      },
      { status: 201 }
    );
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[POST /api/mitra/upload] Error:", error);
    return NextResponse.json(
      { error: "Gagal memproses foto makanan.", detail },
      { status: 500 }
    );
  }
}
