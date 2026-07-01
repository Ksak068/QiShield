"use client";

import { useEffect, useState } from "react";
import { getHistory } from "@/lib/api";
import type { HistoryRecord } from "@/lib/types";

function riskDot(level: string) {
  switch (level) {
    case "high": return "bg-red-500";
    case "medium": return "bg-orange-500";
    default: return "bg-emerald-500";
  }
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function truncate(url: string, max = 50) {
  return url.length > max ? url.slice(0, max) + "…" : url;
}

export default function HistoryTable() {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getHistory(100, 0)
      .then((res) => setRecords(res.results))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-zinc-500 py-8 text-center">Loading history…</p>;
  if (error) return <p className="text-sm text-red-400 py-8 text-center">{error}</p>;
  if (records.length === 0) return <p className="text-sm text-zinc-500 py-8 text-center">No scans yet.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-800 text-left text-zinc-500 text-xs uppercase tracking-wider">
            <th className="pb-2 pr-4 font-medium">Verdict</th>
            <th className="pb-2 pr-4 font-medium">URL</th>
            <th className="pb-2 pr-4 font-medium font-mono">Score</th>
            <th className="pb-2 pr-4 font-medium hidden sm:table-cell">ML</th>
            <th className="pb-2 pr-4 font-medium hidden md:table-cell">Rep</th>
            <th className="pb-2 pr-4 font-medium hidden md:table-cell">LLM</th>
            <th className="pb-2 font-medium">Time</th>
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={r.id} className="border-b border-zinc-800/50 hover:bg-zinc-900/50 transition-colors">
              <td className="py-2.5 pr-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${riskDot(r.riskLevel)}`} />
                  <span className="text-zinc-300 text-xs capitalize">{r.riskLevel}</span>
                </span>
              </td>
              <td className="py-2.5 pr-4 text-zinc-400 font-mono text-xs max-w-[200px] sm:max-w-xs truncate" title={r.url}>
                {truncate(r.url)}
              </td>
              <td className="py-2.5 pr-4 font-mono text-xs text-zinc-300">{r.combinedScore.toFixed(1)}</td>
              <td className="py-2.5 pr-4 font-mono text-xs text-zinc-500 hidden sm:table-cell">{r.mlScore.toFixed(1)}</td>
              <td className="py-2.5 pr-4 font-mono text-xs text-zinc-500 hidden md:table-cell">{r.reputationScore.toFixed(1)}</td>
              <td className="py-2.5 pr-4 font-mono text-xs text-zinc-500 hidden md:table-cell">{r.llmScore !== null ? r.llmScore.toFixed(1) : "—"}</td>
              <td className="py-2.5 text-zinc-500 text-xs whitespace-nowrap">{formatTime(r.scannedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
