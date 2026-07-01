import type { ReputationResult, ReputationProvider } from "./types";
import { config } from "./config";

const PHISHTANK_URL = "https://checkurl.phishtank.com/checkurl/";
const VT_URLS = "https://www.virustotal.com/api/v3/urls";
const VT_ANALYSIS = (id: string) => `https://www.virustotal.com/api/v3/analyses/${id}`;

const cache = new Map<string, { result: ReputationResult; ts: number }>();

function cached(url: string): ReputationResult | null {
  const entry = cache.get(url);
  if (entry && Date.now() - entry.ts < config.cacheTtlMs) return entry.result;
  cache.delete(url);
  return null;
}

function setCached(url: string, result: ReputationResult) {
  cache.set(url, { result, ts: Date.now() });
}

async function phishtank(url: string): Promise<ReputationProvider> {
  try {
    const body = new URLSearchParams({ url, format: "json" });
    if (config.phishtankApiKey) body.set("app_key", config.phishtankApiKey);

    const resp = await fetch(PHISHTANK_URL, {
      method: "POST",
      body,
      headers: { "User-Agent": "QRShield-Scanner/1.0" },
      signal: AbortSignal.timeout(config.reputationTimeoutMs),
    });
    const data: any = await resp.json();
    const results = data?.results ?? {};
    const isListed = Boolean(results.in_database);
    const isVerified = isListed && Boolean(results.valid);

    return {
      provider: "phishtank",
      status: "success",
      isMalicious: isVerified,
      inDatabase: isListed,
      detail: isVerified
        ? "Verified phishing URL"
        : isListed
        ? "Reported but unverified"
        : "Not found in database",
    };
  } catch (e: any) {
    return {
      provider: "phishtank",
      status: "unavailable",
      isMalicious: null,
      inDatabase: null,
      detail: `PhishTank lookup failed: ${e.message}`,
    };
  }
}

async function virustotal(url: string): Promise<ReputationProvider> {
  if (!config.virustotalApiKey) {
    return {
      provider: "virustotal",
      status: "unavailable",
      isMalicious: null,
      inDatabase: null,
      detail: "No API key configured",
    };
  }

  try {
    const submitResp = await fetch(VT_URLS, {
      method: "POST",
      headers: {
        "x-apikey": config.virustotalApiKey,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ url }),
      signal: AbortSignal.timeout(config.reputationTimeoutMs),
    });
    const submitData: any = await submitResp.json();
    const analysisId: string | undefined = submitData?.data?.id;
    if (!analysisId) {
      return {
        provider: "virustotal",
        status: "error",
        isMalicious: null,
        inDatabase: null,
        detail: "VirusTotal did not return an analysis ID",
      };
    }

    const analysisResp = await fetch(VT_ANALYSIS(analysisId), {
      headers: { "x-apikey": config.virustotalApiKey },
      signal: AbortSignal.timeout(config.reputationTimeoutMs),
    });
    const analysisData: any = await analysisResp.json();
    const stats = analysisData?.data?.attributes?.stats ?? {};
    const results = analysisData?.data?.attributes?.results ?? {};

    const malicious = stats.malicious ?? 0;
    const suspicious = stats.suspicious ?? 0;
    const undetected = stats.undetected ?? 0;
    const harmless = stats.harmless ?? 0;
    const total = malicious + suspicious + undetected + harmless;

    let phishingVendors = 0;
    for (const vendor of Object.values<any>(results)) {
      if ((vendor.category ?? "").toLowerCase() === "phishing") phishingVendors++;
    }

    if (total === 0) {
      return {
        provider: "virustotal",
        status: "success",
        isMalicious: false,
        inDatabase: true,
        detail: "No results yet — scan may still be queued",
      };
    }

    const detailParts: string[] = [];
    if (malicious) detailParts.push(`${malicious}/${total} vendors flagged as malicious`);
    if (suspicious) detailParts.push(`${suspicious} suspicious`);
    if (phishingVendors) detailParts.push(`${phishingVendors} specifically flagged as phishing`);

    return {
      provider: "virustotal",
      status: "success",
      isMalicious: malicious > 0,
      inDatabase: true,
      detail: detailParts.length ? detailParts.join("; ") : `${harmless}/${total} vendors found it harmless`,
      stats: { malicious, suspicious, undetected, harmless, total, phishingVendors },
    };
  } catch (e: any) {
    return {
      provider: "virustotal",
      status: "unavailable",
      isMalicious: null,
      inDatabase: null,
      detail: `VirusTotal lookup failed: ${e.message}`,
    };
  }
}

export async function checkReputation(url: string): Promise<ReputationResult> {
  const c = cached(url);
  if (c) return c;

  const providers = await Promise.all([phishtank(url), virustotal(url)]);
  const activeResults = providers.filter((p) => p.status === "success");
  const flaggedCount = activeResults.filter((p) => p.isMalicious).length;

  const reputationScore =
    activeResults.length > 0
      ? Math.round((flaggedCount / activeResults.length) * 10000) / 100
      : 50.0;

  const result: ReputationResult = {
    reputationScore,
    providers,
    activeProviderCount: activeResults.length,
  };

  setCached(url, result);
  return result;
}
