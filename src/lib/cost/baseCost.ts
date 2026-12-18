/**
 * Base cost maths. Deterministic: no LLM is involved anywhere in the cost engine.
 * Prices are always "USD per 1 million tokens", the unit every provider publishes.
 */

export interface TokenPrice {
  /** USD per 1M input tokens */
  inputPerMTok: number;
  /** USD per 1M output tokens */
  outputPerMTok: number;
}

export interface UsageLine {
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
}

const TOKENS_PER_MILLION = 1_000_000;

/** Monthly list-price cost of one workload line, in USD. */
export function monthlyCost(usage: UsageLine, price: TokenPrice): number {
  const { requestsPerMonth, avgInputTokens, avgOutputTokens } = usage;
  // Check only the three numeric fields: callers may pass a wider object
  // (e.g. a full WorkloadLine with a string id), which TypeScript allows.
  for (const [name, value] of Object.entries({ requestsPerMonth, avgInputTokens, avgOutputTokens })) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be a non-negative number, got ${value}`);
    }
  }

  const inputTokens = requestsPerMonth * avgInputTokens;
  const outputTokens = requestsPerMonth * avgOutputTokens;

  return (
    (inputTokens / TOKENS_PER_MILLION) * price.inputPerMTok +
    (outputTokens / TOKENS_PER_MILLION) * price.outputPerMTok
  );
}
