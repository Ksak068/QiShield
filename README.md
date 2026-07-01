# QRShield — QR Code Phishing Scanner

A full-stack QR code security scanner that detects phishing and malicious URLs using **heuristic analysis**, **threat intelligence APIs**, and **LLM-powered reasoning** — all running on Vercel.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Next.js (Vercel)                  │
│                                                      │
│  ┌──────────┐   ┌──────────────┐   ┌──────────────┐ │
│  │   Scan    │   │   History    │   │   Dashboard   │ │
│  │   Page    │   │    Page      │   │  (optional)   │ │
│  └────┬─────┘   └──────┬───────┘   └──────┬────────┘ │
│       │                │                   │          │
│       └────────────────┼───────────────────┘          │
│                        │                              │
│               ┌────────▼────────┐                     │
│               │   API Routes    │                     │
│               │  /api/scan      │                     │
│               │  /api/history   │                     │
│               │  /api/health    │                     │
│               └────────┬────────┘                     │
│                        │                              │
│          ┌─────────────┼─────────────┐                │
│          ▼             ▼             ▼                 │
│  ┌────────────┐ ┌──────────┐ ┌────────────┐          │
│  │  Heuristic │ │Reputation│ │  LLM       │          │
│  │  Analyzer  │ │  APIs    │ │  (OpenAI   │          │
│  │  (rule-    │ │(VT +     │ │   GPT via  │          │
│  │   based)   │ │ PhishTank│ │ OpenRouter)│          │
│  └────────────┘ └──────────┘ └────────────┘          │
│                                                      │
│  ┌────────────────────────────────────────────┐       │
│  │         Risk Assessor (3-way weighted)     │       │
│  │   ML 40% · Reputation 30% · LLM 30%       │       │
│  └────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────┘
```

## Pipeline

| Step | Module | Description |
|---|---|---|
| 1 | QR Decoder | Extracts URL from uploaded QR image (jsQR + Jimp) |
| 2 | Feature Extractor | Analyzes 28 URL features: length, dots, entropy, TLD, keywords, redirects |
| 3 | Heuristic Scorer | Rule-based phishing probability score (ported from Random Forest heuristic) |
| 4 | Reputation Check | Queries VirusTotal v3 API + PhishTank for known malicious reports |
| 5 | LLM Analysis | Sends URL + features to GPT (via OpenRouter) for AI-powered phishing judgment |
| 6 | Risk Assessor | Combines all three scores into a final verdict: Safe / Suspicious / Malicious |
| 7 | Alert Builder | Formats verdict with color, confidence breakdown, and actionable security tips |

## Deployment

### Prerequisites

- A [VirusTotal API key](https://www.virustotal.com/gui/my-apikey) (free tier: 4 lookups/min)
- An [OpenRouter API key](https://openrouter.ai/keys) (free models available)

### One-click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

1. Push this repo to GitHub
2. Import into Vercel (auto-detects Next.js)
3. Add environment variables in Vercel dashboard:

| Variable | Required | Description |
|---|---|---|
| `VIRUSTOTAL_API_KEY` | Yes | VirusTotal API key |
| `OPENROUTER_API_KEY` | Yes | OpenRouter API key |
| `PHISHTANK_API_KEY` | No | PhishTank (optional) |
| `RISK_THRESHOLD_HIGH` | No | Default: 70 |
| `RISK_THRESHOLD_MEDIUM` | No | Default: 40 |
| `ML_WEIGHT` | No | Default: 0.4 |
| `REPUTATION_WEIGHT` | No | Default: 0.3 |
| `LLM_WEIGHT` | No | Default: 0.3 |

### Local Development

```bash
# Copy and fill in your API keys
cp .env.example .env

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Technical Notes

- **QR decoding**: Uses `jsQR` (pure JavaScript) with a Jimp grayscale fallback — no native dependencies required.
- **History storage**: In-memory by default (resets on cold starts). Swap to [Vercel KV](https://vercel.com/docs/storage/vercel-kv) for persistence — the `lib/store.ts` interface is designed for a one-line swap.
- **Rate limits**: VirusTotal's free tier allows 4 lookups per minute. An in-memory cache (TTL: 1 hour) prevents repeated scans of the same URL during demos from burning through the quota.
- **Graceful degradation**: All external services (VT, OpenRouter) fall back gracefully when keys are missing or APIs are unreachable — the scanner never breaks, it just returns a lower-confidence verdict.

## License

MIT
