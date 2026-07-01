import type { Features } from "./types";

const SUSPICIOUS_TLDS = new Set([
  "zip", "review", "country", "kim", "cricket", "science",
  "work", "party", "gq", "link", "xyz", "top", "tk", "ml",
]);

const SUSPICIOUS_KEYWORDS = [
  "login", "verify", "secure", "account", "update",
  "confirm", "banking", "signin", "webscr", "password",
  "suspend", "urgent", "billing", "invoice",
];

const SHORTENING_SERVICES = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly",
  "is.gd", "buff.ly", "rebrand.ly", "cutt.ly",
]);

function shannonEntropy(s: string): number {
  if (!s) return 0;
  const freq: Record<string, number> = {};
  for (const ch of s) freq[ch] = (freq[ch] || 0) + 1;
  const len = s.length;
  return -Object.values(freq).reduce((sum, c) => {
    const p = c / len;
    return sum + p * Math.log2(p);
  }, 0);
}

export function extractFeatures(url: string): Features {
  let normalized = url;
  if (!normalized.startsWith("http://") && !normalized.startsWith("https://")) {
    normalized = "http://" + normalized;
  }

  const parsed = new URL(normalized);
  const hostname = parsed.hostname || "";
  const path = parsed.pathname;
  const hostParts = hostname.split(".");
  const tld = hostParts.length > 1 ? hostParts[hostParts.length - 1] : "";
  const fullUrl = normalized;

  const structural = {
    urlLength: fullUrl.length,
    numDots: (fullUrl.match(/\./g) || []).length,
    numHyphens: (fullUrl.match(/-/g) || []).length,
    numUnderscores: (fullUrl.match(/_/g) || []).length,
    numSlashes: (fullUrl.match(/\//g) || []).length,
    numQuestionMarks: (fullUrl.match(/\?/g) || []).length,
    numEqualSigns: (fullUrl.match(/=/g) || []).length,
    numAtSymbols: (fullUrl.match(/@/g) || []).length,
    numDigits: (fullUrl.match(/\d/g) || []).length,
    hasDoubleSlashRedirect: fullUrl.lastIndexOf("//") > 7 ? 1 : 0,
  };

  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);

  const domain = {
    hostnameLength: hostname.length,
    isIpAddress: isIp ? 1 : 0,
    numSubdomains: Math.max(hostParts.length - 2, 0),
    domainHasHyphen: hostname.includes("-") ? 1 : 0,
    tldLength: tld.length,
    isSuspiciousTld: SUSPICIOUS_TLDS.has(tld.toLowerCase()) ? 1 : 0,
    domainAgeDays: -1,
  };

  const letters = (fullUrl.match(/[a-zA-Z]/g) || []).length;
  const digits = (fullUrl.match(/\d/g) || []).length;

  const lexical = {
    hasSuspiciousKeywords: SUSPICIOUS_KEYWORDS.some((kw) => fullUrl.toLowerCase().includes(kw)) ? 1 : 0,
    isShortenedUrl: [...SHORTENING_SERVICES].some((s) => hostname.includes(s)) ? 1 : 0,
    urlEntropy: Math.round(shannonEntropy(fullUrl) * 10000) / 10000,
    digitLetterRatio: letters > 0 ? Math.round((digits / letters) * 10000) / 10000 : 0,
    pathLength: path.length,
    numParams: parsed.search ? parsed.search.slice(1).split("&").length : 0,
  };

  return {
    ...structural,
    ...domain,
    ...lexical,
    hasIframe: 0,
    hasPasswordField: 0,
    numExternalLinks: 0,
    hasHttps: parsed.protocol === "https:" ? 1 : 0,
    sslCertValid: 0,
  };
}
