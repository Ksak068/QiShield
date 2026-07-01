"use client";

import { useState } from "react";
import ScanUploader from "@/components/ScanUploader";
import ResultCard from "@/components/ResultCard";
import { scanImage, scanUrl } from "@/lib/api";
import type { AlertPayload } from "@/lib/types";

export default function Home() {
  const [result, setResult] = useState<AlertPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleScan = async (file?: File, url?: string) => {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = file ? await scanImage(file) : await scanUrl(url!);
      setResult(res);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-1 pt-4 pb-2">
        <h1 className="text-2xl font-semibold tracking-tight">QR Code Phishing Scanner</h1>
        <p className="text-sm text-zinc-500">Upload a QR code or paste a URL to check for phishing threats</p>
      </div>

      {!result && <ScanUploader onScan={handleScan} loading={loading} />}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-3">
            <div className="w-6 h-6 border-2 border-zinc-600 border-t-zinc-300 rounded-full animate-spin" />
            <p className="text-sm text-zinc-500">Running analysis pipeline…</p>
          </div>
        </div>
      )}

      {error && (
        <div className="border border-red-500/20 bg-red-500/5 rounded-xl p-4">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {result && <ResultCard result={result} onReset={() => setResult(null)} />}
    </div>
  );
}
