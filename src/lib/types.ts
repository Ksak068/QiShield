export interface DecodeResult {
  success: boolean;
  data: string;
  strategyUsed: string;
}

export interface Features {
  urlLength: number;
  numDots: number;
  numHyphens: number;
  numUnderscores: number;
  numSlashes: number;
  numQuestionMarks: number;
  numEqualSigns: number;
  numAtSymbols: number;
  numDigits: number;
  hasDoubleSlashRedirect: number;
  hostnameLength: number;
  isIpAddress: number;
  numSubdomains: number;
  domainHasHyphen: number;
  tldLength: number;
  isSuspiciousTld: number;
  domainAgeDays: number;
  hasSuspiciousKeywords: number;
  isShortenedUrl: number;
  urlEntropy: number;
  digitLetterRatio: number;
  pathLength: number;
  numParams: number;
  hasIframe: number;
  hasPasswordField: number;
  numExternalLinks: number;
  hasHttps: number;
  sslCertValid: number;
}

export interface HeuristicResult {
  score: number;
  classification: "malicious" | "legitimate";
  confidence: number;
}

export interface ReputationProvider {
  provider: string;
  status: string;
  isMalicious: boolean | null;
  inDatabase: boolean | null;
  detail: string;
  stats?: {
    malicious: number;
    suspicious: number;
    undetected: number;
    harmless: number;
    total: number;
    phishingVendors: number;
  };
}

export interface ReputationResult {
  reputationScore: number;
  providers: ReputationProvider[];
  activeProviderCount: number;
}

export interface LLMResult {
  llmScore: number | null;
  isPhishing: boolean | null;
  reason: string;
  confidence: string | null;
  modelUsed: string | null;
  status: string;
}

export interface RiskResult {
  riskLevel: "low" | "medium" | "high";
  combinedScore: number;
  overridden: boolean;
  llmAvailable: boolean;
  breakdown: Record<string, number>;
}

export interface AlertPayload {
  url: string;
  verdict: "Safe" | "Suspicious" | "Malicious";
  subLabel: string;
  color: "green" | "orange" | "red";
  riskLevel: string;
  combinedScore: number;
  overridden: boolean;
  securityTips: string[];
  logId: number | null;
  details: {
    decodeStrategy: string | null;
    ml: {
      score: number;
      classification: string;
      methodUsed: string;
      confidence: number;
    };
    reputation: {
      score: number;
      activeProviderCount: number;
      providers: ReputationProvider[];
    };
    llm?: {
      score: number | null;
      isPhishing: boolean | null;
      reason: string;
      confidence: string | null;
      modelUsed: string | null;
    };
    breakdown: Record<string, number>;
  };
}

export interface HistoryRecord {
  id: number;
  url: string;
  verdict: string;
  riskLevel: string;
  combinedScore: number;
  mlScore: number;
  mlClassification: string;
  reputationScore: number;
  scannedAt: string;
  overridden: boolean;
  llmScore: number | null;
  llmReason: string | null;
}
