export type OpponentPersona = "vc" | "professor" | "judge";
export type SparIntensity = "warmup" | "tough" | "ruthless";

export interface SparScores {
  logic: number;
  evidence: number;
  resilience: number;
}

export interface SparRound {
  roundNumber: number;
  userPoint: string;
  counterArgument: string;
  weakPoint: string;
  steelmanHint: string;
  scores: SparScores;
}

export interface MatchVerdict {
  outcome: "Debate Winner" | "Split Decision" | "Needs Stronger Evidence";
  strongestPoint: string;
  biggestVulnerability: string;
  summary: string;
  finalScore: number;
}

export interface SparApiRequest {
  action: "spar" | "verdict";
  stance: string;
  persona: OpponentPersona;
  intensity: SparIntensity;
  userPoint?: string;
  rounds?: Array<{
    userPoint: string;
    counterArgument: string;
  }>;
}
