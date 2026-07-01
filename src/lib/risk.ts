import type { HeuristicResult, LLMResult, ReputationResult, RiskResult } from "./types";
import { config } from "./config";

export function assessRisk(
  heuristicResult: HeuristicResult,
  reputationResult: ReputationResult,
  llmResult: LLMResult | null
): RiskResult {
  const weightsActive: number[] = [];
  const weightedScores: number[] = [];

  weightedScores.push(heuristicResult.score * config.mlWeight);
  weightsActive.push(config.mlWeight);

  weightedScores.push(reputationResult.reputationScore * config.reputationWeight);
  weightsActive.push(config.reputationWeight);

  const llmUsed = llmResult?.llmScore != null;
  if (llmUsed) {
    weightedScores.push(llmResult!.llmScore! * config.llmWeight);
    weightsActive.push(config.llmWeight);
  }

  const totalWeight = weightsActive.reduce((a, b) => a + b, 0);
  const combinedScore = totalWeight > 0
    ? Math.round((weightedScores.reduce((a, b) => a + b, 0) / totalWeight) * 100) / 100
    : 50;

  let riskLevel: "low" | "medium" | "high";
  if (combinedScore >= config.riskThresholdHigh) riskLevel = "high";
  else if (combinedScore >= config.riskThresholdMedium) riskLevel = "medium";
  else riskLevel = "low";

  let overridden = false;
  if (riskLevel !== "high") {
    const hasVerified = reputationResult.providers.some(
      (p) => p.status === "success" && p.isMalicious === true
    );
    if (hasVerified) {
      riskLevel = "high";
      overridden = true;
    }
  }

  const breakdown: Record<string, number> = {
    ml_score: heuristicResult.score,
    ml_weight: config.mlWeight,
    reputation_score: reputationResult.reputationScore,
    reputation_weight: config.reputationWeight,
  };
  if (llmUsed) {
    breakdown.llm_score = llmResult!.llmScore!;
    breakdown.llm_weight = config.llmWeight;
  }

  return { riskLevel, combinedScore, overridden, llmAvailable: llmUsed, breakdown };
}
