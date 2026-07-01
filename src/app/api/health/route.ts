import { NextResponse } from "next/server";
import { config } from "@/lib/config";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      openrouterConfigured: Boolean(config.openrouterApiKey),
      virustotalConfigured: Boolean(config.virustotalApiKey),
    },
    { status: 200 }
  );
}

export const runtime = "nodejs";
