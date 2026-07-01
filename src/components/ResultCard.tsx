"use client";

import type { AlertPayload } from "@/lib/types";

interface Props {
  result: AlertPayload;
  onReset: () => void;
}

const colorMap = {
  green: { border: "border-emerald-500/30", bg: "bg-emerald-500/5", text: "text-emerald-400", badge: "bg-emerald-500/10 text-emerald-400" },
  orange: { border: "border-orange-500/30", bg: "bg-orange-500/5", text: "text-orange-400", badge: "bg-orange-500/10 text-orange-400" },
  red: { border: "border-red-500/30", bg: "bg-red-500/5", text: "text-red-400", badge: "bg-red-500/10 text-red-400" },
};

function ScoreBar({ value, label, sub }: { value: number; label: string; sub?: string }) {
  const hue = value >= 70 ? 0 : value >= 40 ? 30 : 140;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="text-zinc-300 font-mono">{value.toFixed(1)}</span>
      </div>
      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value}%`, backgroundColor: `hsl(${hue}, 70%, 50%)` }}
        />
      </div>
      {sub && <p className="text-[11px] text-zinc-500">{sub}</p>}
    </div>
  );
}

export default function ResultCard({ result, onReset }: Props) {
  const c = colorMap[result.color];
  const { ml, reputation, llm } = result.details;

  return (
    <div className={`border ${c.border} ${c.bg} rounded-xl p-6 space-y-5`}>
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${c.badge}`}>
              {result.verdict}
            </span>
            {result.overridden && (
              <span className="text-[11px] text-zinc-500 px-1.5 py-0.5 rounded border border-zinc-700">
                Overridden
              </span>
            )}
          </div>
          <p className="text-sm text-zinc-400 break-all max-w-lg">{result.url}</p>
        </div>
        <button onClick={onReset} className="text-zinc-500 hover:text-zinc-300 text-sm px-2 py-1 rounded hover:bg-zinc-800 transition-colors">
          New scan
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ScoreBar
          value={ml.score}
          label="ML Model"
          sub={`${ml.classification} · ${ml.methodUsed} · ${(ml.confidence * 100).toFixed(0)}% confidence`}
        />
        <ScoreBar
          value={reputation.score}
          label="Reputation"
          sub={`${reputation.activeProviderCount} provider(s) active`}
        />
        {llm ? (
          <ScoreBar
            value={llm.score ?? 50}
            label="LLM Analysis"
            sub={llm.modelUsed?.split("/").pop()?.replace(":free", "") ?? "unknown"}
          />
        ) : (
          <div className="space-y-1 opacity-50">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">LLM Analysis</span>
              <span className="text-zinc-500 font-mono">N/A</span>
            </div>
            <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full w-0 rounded-full bg-zinc-600" />
            </div>
            <p className="text-[11px] text-zinc-600">No key configured</p>
          </div>
        )}
      </div>

      {result.details.breakdown && (
        <div className="flex flex-wrap gap-3 text-xs text-zinc-500 pt-1 border-t border-zinc-800">
          {Object.entries(result.details.breakdown).map(([k, v]) => (
            <span key={k}>{k.replace(/_/g, " ")}: <span className="text-zinc-300 font-mono">{typeof v === "number" ? v.toFixed(2) : String(v)}</span></span>
          ))}
        </div>
      )}

      {result.securityTips.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-zinc-800">
          <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">Security Tips</p>
          <ul className="space-y-1">
            {result.securityTips.map((tip, i) => (
              <li key={i} className="text-xs text-zinc-400 flex gap-2">
                <span className="text-zinc-600 mt-0.5 shrink-0">•</span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
