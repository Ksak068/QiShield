import type {
  DecodeResult,
  HeuristicResult,
  LLMResult,
  ReputationResult,
  RiskResult,
  AlertPayload,
} from "./types";

const VERDICT_MAP: Record<string, { verdict: "Safe" | "Suspicious" | "Malicious"; subLabel: string; color: "green" | "orange" | "red" }> = {
  low: { verdict: "Safe", subLabel: "Legitimate", color: "green" },
  medium: { verdict: "Suspicious", subLabel: "Proceed with caution", color: "orange" },
  high: { verdict: "Malicious", subLabel: "Phishing", color: "red" },
};

const GENERAL_TIPS = [
  "Never enter passwords or payment details on a page you reached by scanning a QR code, unless you fully trust the source.",
  "Check that the URL matches the organization you expect before proceeding.",
  "Be cautious of QR codes in public places (posters, parking meters, flyers) — they can be tampered with or covered by a sticker.",
];

const HIGH_RISK_TIPS = [
  "Do not enter any personal information, login credentials, or payment details on this page.",
  "Close this page immediately and do not proceed further.",
  "If you already entered credentials on this site, change your password immediately and enable two-factor authentication.",
  "Report this QR code if it was found in a public or shared location.",
];

const MEDIUM_RISK_TIPS = [
  "Verify the domain name carefully — look for misspellings or unusual characters.",
  "Avoid entering sensitive information until you've confirmed the site's legitimacy through an official channel.",
  "Consider navigating to the organization's site directly rather than through this link.",
];

const LOW_RISK_TIPS = [
  "This URL shows no signs of phishing based on current analysis, but always stay alert with unfamiliar links.",
];

function buildTips(riskLevel: string, overridden: boolean, llmReason: string): string[] {
  const tips = [...GENERAL_TIPS];
  if (llmReason) tips.unshift(`LLM analysis: ${llmReason}`);

  if (riskLevel === "high") {
    const highTips = [...HIGH_RISK_TIPS, ...tips];
    if (overridden) highTips.unshift("This URL has been confirmed as phishing by an external threat intelligence source.");
    return highTips;
  }
  if (riskLevel === "medium") return [...MEDIUM_RISK_TIPS, ...tips];
  return [...LOW_RISK_TIPS, ...tips];
}

export function buildAlert(
  url: string,
  decodeResult: DecodeResult,
  heuristicResult: HeuristicResult,
  reputationResult: ReputationResult,
  riskResult: RiskResult,
  llmResult: LLMResult | null
): AlertPayload {
  const verdictInfo = VERDICT_MAP[riskResult.riskLevel];
  const llmReason = llmResult?.status === "success" ? llmResult.reason : "";

  const payload: AlertPayload = {
    url,
    verdict: verdictInfo.verdict,
    subLabel: verdictInfo.subLabel,
    color: verdictInfo.color,
    riskLevel: riskResult.riskLevel,
    combinedScore: riskResult.combinedScore,
    overridden: riskResult.overridden,
    securityTips: buildTips(riskResult.riskLevel, riskResult.overridden, llmReason),
    logId: null,
    details: {
      decodeStrategy: decodeResult.strategyUsed,
      ml: {
        score: heuristicResult.score,
        classification: heuristicResult.classification,
        methodUsed: "heuristic_fallback",
        confidence: heuristicResult.confidence,
      },
      reputation: {
        score: reputationResult.reputationScore,
        activeProviderCount: reputationResult.activeProviderCount,
        providers: reputationResult.providers,
      },
      breakdown: riskResult.breakdown,
    },
  };

  if (llmResult?.status === "success") {
    payload.details.llm = {
      score: llmResult.llmScore,
      isPhishing: llmResult.isPhishing,
      reason: llmResult.reason,
      confidence: llmResult.confidence,
      modelUsed: llmResult.modelUsed,
    };
  }

  return payload;
}
