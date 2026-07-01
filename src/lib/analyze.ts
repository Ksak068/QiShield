import type { AlertPayload, DecodeResult } from "./types";
import { extractFeatures } from "./features";
import { heuristicScore } from "./heuristic";
import { checkReputation } from "./reputation";
import { analyzeLlm } from "./llm";
import { assessRisk } from "./risk";
import { buildAlert } from "./alert";
import { storeScan } from "./store";
import { decodeQr } from "./qr";
import { config } from "./config";

const ALLOWED = config.allowedExtensions;
const MAX_BYTES = config.maxUploadSizeMb * 1024 * 1024;

function looksLikeUrl(text: string): boolean {
  const t = text.trim().toLowerCase();
  return t.startsWith("http://") || t.startsWith("https://") || (t.includes(".") && !t.includes(" "));
}

export async function scanImage(imageBuffer: Buffer, filename: string): Promise<AlertPayload> {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (!ext || !(ALLOWED as readonly string[]).includes(ext)) {
    throw new Error(`Unsupported file type. Allowed: ${ALLOWED.join(", ")}`);
  }
  if (imageBuffer.length > MAX_BYTES) {
    throw new Error(`File too large. Max ${config.maxUploadSizeMb}MB.`);
  }

  const decodeResult = await decodeQr(imageBuffer);
  const url = decodeResult.data;

  if (!looksLikeUrl(url)) {
    throw new Error(`Decoded QR content does not appear to be a URL: ${url}`);
  }

  return runPipeline(url, decodeResult);
}

export async function scanUrl(url: string): Promise<AlertPayload> {
  if (!looksLikeUrl(url)) {
    throw new Error("Provided input does not appear to be a URL.");
  }

  const decodeResult: DecodeResult = { success: true, data: url, strategyUsed: "direct_input" };
  return runPipeline(url, decodeResult);
}

async function runPipeline(url: string, decodeResult: DecodeResult): Promise<AlertPayload> {
  const features = extractFeatures(url);
  const heuristic = heuristicScore(features);
  const reputation = await checkReputation(url);
  const llm = await analyzeLlm(url, features, reputation);
  const risk = assessRisk(heuristic, reputation, llm);
  const payload = buildAlert(url, decodeResult, heuristic, reputation, risk, llm);

  try {
    payload.logId = storeScan(payload);
  } catch {
    payload.logId = null;
  }

  return payload;
}
