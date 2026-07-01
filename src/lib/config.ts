export const config = {
  virustotalApiKey: process.env.VIRUSTOTAL_API_KEY || "",
  phishtankApiKey: process.env.PHISHTANK_API_KEY || "",
  openrouterApiKey: process.env.OPENROUTER_API_KEY || "",

  openrouterPrimaryModel: process.env.OPENROUTER_PRIMARY_MODEL || "openai/gpt-oss-120b:free",
  openrouterFallbackModel: process.env.OPENROUTER_FALLBACK_MODEL || "openai/gpt-oss-20b:free",
  openrouterTimeoutMs: Number(process.env.OPENROUTER_TIMEOUT_MS) || 8000,

  reputationTimeoutMs: Number(process.env.REPUTATION_TIMEOUT_MS) || 8000,
  cacheTtlMs: Number(process.env.CACHE_TTL_MS) || 3600000,

  riskThresholdHigh: Number(process.env.RISK_THRESHOLD_HIGH) || 70,
  riskThresholdMedium: Number(process.env.RISK_THRESHOLD_MEDIUM) || 40,

  mlWeight: Number(process.env.ML_WEIGHT) || 0.4,
  reputationWeight: Number(process.env.REPUTATION_WEIGHT) || 0.3,
  llmWeight: Number(process.env.LLM_WEIGHT) || 0.3,

  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB) || 5,
  allowedExtensions: ["png", "jpg", "jpeg", "webp"] as const,
};
