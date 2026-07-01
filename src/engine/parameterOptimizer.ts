export interface ParameterCandidate {
  emaPeriod: number;
  atrPeriod: number;
  atrMultiplier: number;
  signalScoreThreshold: number;
  riskScoreThreshold: number;
  volumeThreshold: number;
}

export interface OptimizerResult {
  candidate: ParameterCandidate;
  status: "candidate_only" | "validated" | "rejected";
  requiredTests: string[];
  warning: string;
}

export const createOptimizerCandidate = (candidate: ParameterCandidate): OptimizerResult => ({
  candidate,
  status: "candidate_only",
  requiredTests: ["Out-of-Sample Test", "Walk Forward Testing", "Monte Carlo Simulation"],
  warning: "Parameter candidates must not be promoted to live strategy before validation to avoid overfitting.",
});
