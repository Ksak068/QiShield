import type { AlertPayload, HistoryRecord } from "./types";

// In-memory store — resets on cold start (Vercel serverless).
// Swap to Vercel KV for persistence:
//   import { kv } from "@vercel/kv";
//   kv.lpush("scans", record)
//   kv.lrange("scans", 0, 99)
const scans: HistoryRecord[] = [];
let nextId = 1;

export function storeScan(payload: AlertPayload): number {
  const id = nextId++;
  const record: HistoryRecord = {
    id,
    url: payload.url,
    verdict: payload.verdict,
    riskLevel: payload.riskLevel,
    combinedScore: payload.combinedScore,
    mlScore: payload.details.ml.score,
    mlClassification: payload.details.ml.classification,
    reputationScore: payload.details.reputation.score,
    scannedAt: new Date().toISOString(),
    overridden: payload.overridden,
    llmScore: payload.details.llm?.score ?? null,
    llmReason: payload.details.llm?.reason ?? null,
  };
  scans.unshift(record);
  return id;
}

export function getScanHistory(limit = 50, offset = 0): HistoryRecord[] {
  return scans.slice(offset, offset + limit);
}
