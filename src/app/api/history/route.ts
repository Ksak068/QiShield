import { NextRequest, NextResponse } from "next/server";
import { getScanHistory } from "@/lib/store";

const MAX_LIMIT = 200;
const DEFAULT_LIMIT = 50;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let limit = DEFAULT_LIMIT;
    let offset = 0;

    const limitParam = searchParams.get("limit");
    const offsetParam = searchParams.get("offset");

    if (limitParam) {
      limit = parseInt(limitParam, 10);
      if (isNaN(limit) || limit < 1 || limit > MAX_LIMIT) {
        return NextResponse.json({ error: `'limit' must be between 1 and ${MAX_LIMIT}` }, { status: 400 });
      }
    }
    if (offsetParam) {
      offset = parseInt(offsetParam, 10);
      if (isNaN(offset) || offset < 0) {
        return NextResponse.json({ error: "'offset' must be >= 0" }, { status: 400 });
      }
    }

    const results = getScanHistory(limit, offset);
    return NextResponse.json({ count: results.length, limit, offset, results }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: "Could not retrieve scan history." }, { status: 500 });
  }
}

export const runtime = "nodejs";
