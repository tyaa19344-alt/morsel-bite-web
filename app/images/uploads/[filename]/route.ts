import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, connection, type NextRequest } from "next/server";

const SAFE_FILENAME = /^[a-zA-Z0-9._-]+$/;

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(
  _request: NextRequest,
  ctx: { params: Promise<{ filename: string }> }
) {
  await connection();
  const { filename } = await ctx.params;

  if (!filename || !SAFE_FILENAME.test(filename) || filename.includes("..")) {
    return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  }

  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const contentType = EXT_TO_CONTENT_TYPE[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported file type." }, { status: 404 });
  }

  const filePath = path.join(
    process.cwd(),
    "public",
    "images",
    "uploads",
    filename
  );

  try {
    const buffer = await readFile(filePath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }
}
