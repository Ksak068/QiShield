import { NextRequest, NextResponse } from "next/server";
import { scanImage, scanUrl } from "@/lib/analyze";
import { config } from "@/lib/config";

export async function POST(req: NextRequest) {
  try {
    const ct = req.headers.get("content-type") || "";

    // --- Path A: QR image upload ---
    if (ct.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("image") as File | null;

      if (!file || file.size === 0) {
        return NextResponse.json({ error: "No file selected." }, { status: 400 });
      }

      const ext = file.name.split(".").pop()?.toLowerCase();
      if (!ext || !(config.allowedExtensions as readonly string[]).includes(ext)) {
        return NextResponse.json(
          { error: `Unsupported file type. Allowed: ${config.allowedExtensions.join(", ")}` },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await scanImage(buffer, file.name);
      return NextResponse.json(result, { status: 200 });
    }

    // --- Path B: direct URL ---
    const body = await req.json().catch(() => ({}));
    const url = (body.url ?? "").trim();

    if (!url) {
      return NextResponse.json({ error: "No 'url' provided in request body." }, { status: 400 });
    }

    const result = await scanUrl(url);
    return NextResponse.json(result, { status: 200 });
  } catch (e: any) {
    const status = e.name === "QRDecodeError" ? 422 : 400;
    return NextResponse.json({ error: e.message }, { status });
  }
}

export const runtime = "nodejs";
