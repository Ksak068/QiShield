import type { Features, LLMResult, ReputationResult } from "./types";
import { config } from "./config";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function buildPrompt(url: string, features: Features, reputationResult: ReputationResult): string {
  const providerLines = reputationResult.providers
    .map((p) => `  ${p.provider}: ${p.status} — ${p.detail}`)
    .join("\n");

  const suspiciousKeywords = [
    "login", "verify", "secure", "account", "update", "confirm",
    "banking", "signin", "webscr", "password", "suspend", "urgent",
    "billing", "invoice",
  ].filter((kw) => url.toLowerCase().includes(kw));

  return `You are a phishing URL detection expert. Analyze this URL and return ONLY valid JSON.

URL: ${url}

Features extracted:
- URL length: ${features.urlLength}
- Number of dots: ${features.numDots}
- Has suspicious keywords: ${suspiciousKeywords.length ? suspiciousKeywords.join(", ") : "none"}
- Has IP address as domain: ${Boolean(features.isIpAddress)}
- Suspicious TLD: ${Boolean(features.isSuspiciousTld)}
- Is shortened URL: ${Boolean(features.isShortenedUrl)}
- Domain has hyphen: ${Boolean(features.domainHasHyphen)}
- Has double slash redirect: ${Boolean(features.hasDoubleSlashRedirect)}
- Number of subdomains: ${features.numSubdomains}
- URL entropy: ${features.urlEntropy.toFixed(4)}
- Uses HTTPS: ${Boolean(features.hasHttps)}
- Has password field in page: ${Boolean(features.hasPasswordField)}
- Has iframe: ${Boolean(features.hasIframe)}

Reputation provider results:
${providerLines}

Return ONLY this JSON with no markdown, no backticks, no explanation:
{"risk_score": <0-100>, "is_phishing": <true|false>, "reason": "<one sentence explanation>", "confidence": "<low|medium|high>"}

risk_score: 0 = completely safe, 100 = definitely malicious. Base this on URL structure, keywords, domain tricks, entropy, and provider data.
is_phishing: true if you believe this is a phishing attempt.
reason: ONE short sentence explaining the key finding.
confidence: your confidence level in this assessment.`;
}

function parseResponse(content: string): Record<string, any> | null {
  let cleaned = content.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.split("\n").slice(1).join("\n");
    cleaned = cleaned.replace(/```\s*$/, "").trim();
  }
  if (cleaned.startsWith("json")) cleaned = cleaned.slice(4).trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

async function callModel(model: string, prompt: string): Promise<Record<string, any> | null> {
  if (!config.openrouterApiKey) return null;

  try {
    const resp = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.openrouterApiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://qrshield.vercel.app",
        "X-Title": "QRShield",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 200,
      }),
      signal: AbortSignal.timeout(config.openrouterTimeoutMs),
    });
    if (!resp.ok) return null;
    const data: any = await resp.json();
    const content: string = data?.choices?.[0]?.message?.content ?? "";
    if (!content) return null;
    return parseResponse(content);
  } catch {
    return null;
  }
}

export async function analyzeLlm(
  url: string,
  features: Features,
  reputationResult: ReputationResult
): Promise<LLMResult> {
  if (!config.openrouterApiKey) {
    return {
      llmScore: null,
      isPhishing: null,
      reason: "No API key configured",
      confidence: null,
      modelUsed: null,
      status: "unavailable",
    };
  }

  const prompt = buildPrompt(url, features, reputationResult);
  const models = [config.openrouterPrimaryModel, config.openrouterFallbackModel];

  for (const model of models) {
    const result = await callModel(model, prompt);
    if (result) {
      const score = result.risk_score != null ? Math.max(0, Math.min(100, Number(result.risk_score))) : null;
      return {
        llmScore: score,
        isPhishing: result.is_phishing ?? null,
        reason: result.reason ?? "",
        confidence: result.confidence ?? null,
        modelUsed: model,
        status: "success",
      };
    }
  }

  return {
    llmScore: null,
    isPhishing: null,
    reason: "LLM analysis unavailable (all models failed)",
    confidence: null,
    modelUsed: null,
    status: "unavailable",
  };
}
