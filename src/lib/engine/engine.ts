/**
 * The cost engine. Pure, deterministic functions: same input, same output.
 * No LLM is used here. See ARCHITECTURE.md for why the levers run in this order.
 *
 * Lever order (each step prices the workload *after* all earlier steps):
 *   1. downgrade  – pick the cheapest model that meets the quality bar.
 *   2. routing    – send an assumed share of easy requests to a small model.
 *   3. caching    – cache the repeated prefix, on the models chosen in 1–2.
 *   4. batch      – run the "can wait" share at the batch / off-peak discount.
 * Committed capacity (Meterline) is reported separately, on top of the result.
 *
 * Model choice goes first because it changes which cache and batch prices apply:
 * caching savings on a model you are about to replace are not real savings.
 * Because every step starts from the previous step's cost, the savings add up
 * exactly to (current cost - optimised cost): nothing is counted twice.
 */
import type { ModelPrice } from "@/lib/pricing/types";
import { monthlyCost } from "@/lib/cost/baseCost";
import type {
  Lever,
  LeverStep,
  LineResult,
  ModelOption,
  QualityRequirement,
  ReportResult,
  TaskType,
  Tier,
  TierTable,
  WorkloadLine,
} from "./types";

export const ASSUMPTIONS = {
  /**
   * Share of requests a router can safely send to a small model.
   * Deliberately conservative: real traffic often has more easy requests,
   * but a router that misjudges costs quality, so we under-promise.
   */
  routingEasyShare: 0.2,
  /** Share of cached-prefix reads that hit the cache (the rest pay a cache write). */
  cacheHitRate: 0.9,
  /** Prefixes shorter than this are not cached (providers have minimum lengths, often 1,024 tokens). */
  minCacheablePrefixTokens: 1024,
  /** Meterline committed-use discount: flat 20% off, as stated in the brief. */
  meterlineDiscount: 0.2,
  highSavingsThreshold: 1000,
  lowSavingsThreshold: 50,
  /** OpenAI bills "long context" rates above this many input tokens; not modelled. */
  openAiLongContextTokens: 272_000,
} as const;

export interface Catalog {
  models: readonly ModelPrice[];
  tiers: TierTable;
}

const MAX_TIER: Record<QualityRequirement, Tier> = {
  frontier: 1,
  good_enough: 2,
  cheapest: 3,
};

const TIER_LABEL: Record<Tier, string> = {
  1: "frontier",
  2: "strong",
  3: "basic",
};

const QUALITY_LABEL: Record<QualityRequirement, string> = {
  frontier: "must stay frontier",
  good_enough: "good enough is fine",
  cheapest: "cheapest that works",
};

const PER_TOKEN = 1 / 1_000_000;

interface PricingFlags {
  caching: boolean;
  deferring: boolean;
}

function canCache(model: ModelPrice, line: WorkloadLine): boolean {
  const prefixTokens = line.avgInputTokens * line.cachedPrefixShare;
  return model.cacheReadPerMTok !== null && prefixTokens >= ASSUMPTIONS.minCacheablePrefixTokens;
}

/** USD cost of one request on `model`, with the given levers switched on. */
export function costPerRequest(model: ModelPrice, line: WorkloadLine, flags: PricingFlags): number {
  const long =
    model.longContext && line.avgInputTokens > model.longContext.thresholdTokens
      ? model.longContext.multiplier
      : 1;
  const input = model.inputPerMTok * PER_TOKEN * long;
  const output = model.outputPerMTok * PER_TOKEN * long;

  const outputCost = line.avgOutputTokens * output;
  const uncached = line.avgInputTokens * input + outputCost;

  let normal = uncached;
  if (flags.caching && canCache(model, line) && model.cacheReadPerMTok !== null) {
    const read = model.cacheReadPerMTok * PER_TOKEN * long;
    const write = (model.cacheWritePerMTok ?? model.inputPerMTok) * PER_TOKEN * long;
    const hit = ASSUMPTIONS.cacheHitRate;
    const prefix = line.avgInputTokens * line.cachedPrefixShare;
    const rest = line.avgInputTokens - prefix;
    normal = rest * input + prefix * (hit * read + (1 - hit) * write) + outputCost;
  }

  const multiplier = model.deferredMultiplier;
  if (!flags.deferring || multiplier === null || line.deferrableShare === 0) return normal;

  // Some providers do not combine the batch discount with cache pricing:
  // then a deferred request pays whichever is cheaper, never both discounts.
  const deferred = model.deferredStacksWithCache
    ? normal * multiplier
    : Math.min(uncached * multiplier, normal);
  return (1 - line.deferrableShare) * normal + line.deferrableShare * deferred;
}

/** Monthly cost when `routedShare` of requests go to `router` and the rest to `primary`. */
function mixCost(
  primary: ModelPrice,
  router: ModelPrice | null,
  routedShare: number,
  line: WorkloadLine,
  flags: PricingFlags,
): number {
  const main = costPerRequest(primary, line, flags);
  const perRequest =
    router && routedShare > 0
      ? (1 - routedShare) * main + routedShare * costPerRequest(router, line, flags)
      : main;
  return perRequest * line.requestsPerMonth;
}

function listCost(model: ModelPrice, line: WorkloadLine): number {
  const long =
    model.longContext && line.avgInputTokens > model.longContext.thresholdTokens
      ? model.longContext.multiplier
      : 1;
  return monthlyCost(line, {
    inputPerMTok: model.inputPerMTok * long,
    outputPerMTok: model.outputPerMTok * long,
  });
}

export function validateLine(line: WorkloadLine): void {
  const counts = {
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
  };
  for (const [name, value] of Object.entries(counts)) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be a non-negative number, got ${value}`);
    }
  }
  for (const [name, value] of Object.entries({
    cachedPrefixShare: line.cachedPrefixShare,
    deferrableShare: line.deferrableShare,
  })) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(`${name} must be between 0 and 1, got ${value}`);
    }
  }
}

function tierOf(tiers: TierTable, modelId: string, task: TaskType): Tier | undefined {
  return tiers[modelId]?.[task];
}

/** Non-legacy models that meet the quality bar for this task, cheapest first. */
export function eligibleModels(line: WorkloadLine, catalog: Catalog): ModelOption[] {
  const maxTier = MAX_TIER[line.quality];
  const current = catalog.models.find((m) => m.id === line.modelId);
  return catalog.models
    .filter((m) => !m.legacy)
    .flatMap((model) => {
      const tier = tierOf(catalog.tiers, model.id, line.taskType);
      if (tier === undefined || tier > maxTier) return [];
      const sameProvider = current?.provider === model.provider;
      const tradeOff =
        {
          1: "Frontier quality on this task.",
          2: "Strong quality; may miss some of the hardest cases.",
          3: "Basic quality; fine for simple, well-defined requests.",
        }[tier] +
        (sameProvider
          ? " Same provider: smallest migration."
          : " New provider: needs a new API key and prompt re-testing.");
      return [{ model, tier, monthlyCost: listCost(model, line), tradeOff }];
    })
    .sort((a, b) => a.monthlyCost - b.monthlyCost);
}

function step(
  lever: Lever,
  before: number,
  after: number,
  appliedNote: string,
  skippedNote: string,
): LeverStep {
  const applied = after < before - 1e-9;
  return {
    lever,
    applied,
    costAfter: applied ? after : before,
    saving: applied ? before - after : 0,
    note: applied ? appliedNote : skippedNote,
  };
}

const pct = (share: number) => `${Math.round(share * 100)}%`;

export function analyseLine(line: WorkloadLine, catalog: Catalog): LineResult {
  validateLine(line);
  const current = catalog.models.find((m) => m.id === line.modelId);
  if (!current) throw new Error(`Unknown model id: ${line.modelId}`);

  const warnings: string[] = [];
  const currentCost = listCost(current, line);
  const options = eligibleModels(line, catalog);

  // 1. Downgrade
  const cheapest = options[0];
  const target = cheapest && cheapest.monthlyCost < currentCost ? cheapest.model : current;
  const downgrade = step(
    "downgrade",
    currentCost,
    listCost(target, line),
    `Switch ${current.name} → ${target.name}.`,
    "No cheaper model meets your quality bar for this task.",
  );

  // 2. Routing: only if a cheaper "works for this task" model exists than the one we kept.
  const routerOption = eligibleModels({ ...line, quality: "cheapest" }, catalog)[0];
  const router =
    line.quality !== "cheapest" && routerOption && routerOption.model.id !== target.id
      ? routerOption.model
      : null;
  const share = router ? ASSUMPTIONS.routingEasyShare : 0;
  const noFlags = { caching: false, deferring: false };
  const routing = step(
    "routing",
    downgrade.costAfter,
    mixCost(target, router, share, line, noFlags),
    `Route an estimated ${pct(share)} of easy requests to ${router?.name}.`,
    line.quality === "cheapest"
      ? "Already on the cheapest model that works, so there is nothing to route to."
      : "No cheaper model to route easy requests to.",
  );
  const routedShare = routing.applied ? share : 0;

  // 3. Caching, priced on the models chosen above.
  const caching = step(
    "caching",
    routing.costAfter,
    mixCost(target, router, routedShare, line, { caching: true, deferring: false }),
    `Cache the repeated ${pct(line.cachedPrefixShare)} of each prompt (assumes ${pct(ASSUMPTIONS.cacheHitRate)} cache hits).`,
    line.cachedPrefixShare === 0
      ? "No repeated prefix to cache."
      : target.cacheReadPerMTok === null
        ? `${target.name} has no prompt caching.`
        : !canCache(target, line)
          ? `Repeated prefix is under ${ASSUMPTIONS.minCacheablePrefixTokens} tokens, below providers' cache minimum.`
          : "Caching would not lower the cost for this workload.",
  );

  // 4. Batch / off-peak on the share that can wait.
  const batch = step(
    "batch",
    caching.costAfter,
    mixCost(target, router, routedShare, line, { caching: caching.applied, deferring: true }),
    `Send the ${pct(line.deferrableShare)} of requests that can wait through ${
      target.deferredKind === "off-peak" ? "off-peak hours" : "the Batch API"
    } (${pct(1 - (target.deferredMultiplier ?? 1))} off).`,
    line.deferrableShare === 0
      ? "No requests can wait, so batch pricing does not apply."
      : `${target.name} has no batch discount.`,
  );

  const steps = [downgrade, routing, caching, batch];
  const optimizedCost = batch.costAfter;

  if (
    (current.provider === "openai" || target.provider === "openai") &&
    line.avgInputTokens > ASSUMPTIONS.openAiLongContextTokens
  ) {
    warnings.push(
      "Prompts over 272K tokens pay OpenAI's long-context rates, which this estimate does not include.",
    );
  }

  return {
    line,
    current,
    recommended: target,
    currentCost,
    optimizedCost,
    steps,
    options: options.slice(0, 3),
    reason: buildReason(line, current, target, currentCost, downgrade, steps, catalog),
    warnings,
  };
}

function buildReason(
  line: WorkloadLine,
  current: ModelPrice,
  target: ModelPrice,
  currentCost: number,
  downgrade: LeverStep,
  steps: LeverStep[],
  catalog: Catalog,
): string {
  if (downgrade.applied) {
    const tier = tierOf(catalog.tiers, target.id, line.taskType) ?? 3;
    const cut = Math.round((downgrade.saving / currentCost) * 100);
    return `${target.name} is rated ${TIER_LABEL[tier]} for ${line.taskType} (your bar: "${QUALITY_LABEL[line.quality]}") and costs ${cut}% less than ${current.name} for this workload.`;
  }
  const used = steps.filter((s) => s.applied).map((s) => s.lever);
  if (used.length > 0) {
    return `Keep ${current.name}; the savings come from ${used.join(" and ")}.`;
  }
  return `${current.name} is already the cheapest setup that meets your bar for this task.`;
}

export function analyseWorkload(lines: WorkloadLine[], catalog: Catalog): ReportResult {
  const results = lines.map((line) => analyseLine(line, catalog));
  const savingsByLever: Record<Lever, number> = { downgrade: 0, routing: 0, caching: 0, batch: 0 };
  for (const result of results) {
    for (const s of result.steps) savingsByLever[s.lever] += s.saving;
  }

  const currentMonthly = sum(results.map((r) => r.currentCost));
  const optimizedMonthly = sum(results.map((r) => r.optimizedCost));
  const monthlySavings = currentMonthly - optimizedMonthly;

  return {
    lines: results,
    currentMonthly,
    optimizedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsByLever,
    meterlineExtraMonthly: optimizedMonthly * ASSUMPTIONS.meterlineDiscount,
    savingsBand:
      monthlySavings > ASSUMPTIONS.highSavingsThreshold
        ? "high"
        : monthlySavings < ASSUMPTIONS.lowSavingsThreshold
          ? "low"
          : "normal",
  };
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}
