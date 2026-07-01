import type { AlertPayload, HistoryRecord } from "./types";

export type { AlertPayload as ScanResult, HistoryRecord };

export async function scanImage(file: File): Promise<AlertPayload> {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch("/api/scan", { method: "POST", body: form });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function scanUrl(url: string): Promise<AlertPayload> {
  const res = await fetch("/api/scan", {
    method: "POST",
    body: JSON.stringify({ url }),
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function getHistory(limit = 50, offset = 0): Promise<{ count: number; limit: number; offset: number; results: HistoryRecord[] }> {
  const res = await fetch(`/api/history?limit=${limit}&offset=${offset}`);
  if (!res.ok) throw new Error("Could not retrieve scan history.");
  return res.json();
}

export async function getHealth(): Promise<{ status: string; openrouterConfigured: boolean; virustotalConfigured: boolean }> {
  const res = await fetch("/api/health");
  return res.json();
}
