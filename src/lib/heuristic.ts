import type { Features, HeuristicResult } from "./types";

const WEIGHTS: Record<string, number> = {
  isIpAddress: 15,
  isSuspiciousTld: 10,
  hasSuspiciousKeywords: 12,
  isShortenedUrl: 8,
  domainHasHyphen: 5,
  hasDoubleSlashRedirect: 8,
  numSubdomains: 4,
  hasPasswordField: 10,
  hasIframe: 6,
  urlEntropy: 3,
  hasHttps: -10,
  sslCertValid: -10,
};

function featureVal(f: Features, key: string): number {
  return (f as any)[key] ?? 0;
}

export function heuristicScore(features: Features): HeuristicResult {
  let score = 30;

  score += WEIGHTS.isIpAddress * features.isIpAddress;
  score += WEIGHTS.isSuspiciousTld * features.isSuspiciousTld;
  score += WEIGHTS.hasSuspiciousKeywords * features.hasSuspiciousKeywords;
  score += WEIGHTS.isShortenedUrl * features.isShortenedUrl;
  score += WEIGHTS.domainHasHyphen * features.domainHasHyphen;
  score += WEIGHTS.hasDoubleSlashRedirect * features.hasDoubleSlashRedirect;
  score += Math.min(features.numSubdomains, 4) * WEIGHTS.numSubdomains;
  score += WEIGHTS.hasPasswordField * features.hasPasswordField;
  score += WEIGHTS.hasIframe * features.hasIframe;

  const entropyExcess = Math.max(features.urlEntropy - 3.5, 0);
  score += entropyExcess * WEIGHTS.urlEntropy;

  score += WEIGHTS.hasHttps * features.hasHttps;
  score += WEIGHTS.sslCertValid * features.sslCertValid;

  score = Math.max(0, Math.min(100, score));
  const classification = score >= 50 ? "malicious" : "legitimate";
  const confidence = Math.round(Math.abs(score - 50) / 50 * 10000) / 10000;

  return { score: Math.round(score * 100) / 100, classification, confidence };
}
