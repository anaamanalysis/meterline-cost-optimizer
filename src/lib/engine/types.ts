import type { ModelPrice } from "@/lib/pricing/types";

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "codegen",
  "rag",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = ["frontier", "good_enough", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

/** 1 = frontier, 2 = strong, 3 = basic but works. Lower is better. */
export type Tier = 1 | 2 | 3;

/** Quality tier of each model per task type. A missing entry means "not suitable". */
export type TierTable = Record<string, Partial<Record<TaskType, Tier>>>;

export interface WorkloadLine {
  id: string;
  label?: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** 0–1: share of input tokens that is a repeated prefix (system prompt, shared context). */
  cachedPrefixShare: number;
  /** 0–1: share of requests that can wait up to 24 hours. */
  deferrableShare: number;
}

export type Lever = "downgrade" | "routing" | "caching" | "batch";

export interface LeverStep {
  lever: Lever;
  applied: boolean;
  /** Monthly cost after this lever (and all earlier ones). */
  costAfter: number;
  /** costBefore - costAfter. Never negative. */
  saving: number;
  note: string;
}

export interface ModelOption {
  model: ModelPrice;
  tier: Tier;
  /** Monthly list-price cost of this line on this model, before caching/batch. */
  monthlyCost: number;
  tradeOff: string;
}

export interface LineResult {
  line: WorkloadLine;
  current: ModelPrice;
  recommended: ModelPrice;
  currentCost: number;
  /** Cost after all self-serve levers (downgrade, routing, caching, batch). */
  optimizedCost: number;
  steps: LeverStep[];
  /** Up to three cheapest models that meet the quality requirement. */
  options: ModelOption[];
  reason: string;
  warnings: string[];
}

export interface ReportResult {
  lines: LineResult[];
  currentMonthly: number;
  optimizedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  savingsByLever: Record<Lever, number>;
  /** Extra monthly saving from Meterline committed capacity, on top of optimizedMonthly. */
  meterlineExtraMonthly: number;
  /** "high" > $1,000/mo, "low" < $50/mo, else "normal". */
  savingsBand: "high" | "normal" | "low";
}
