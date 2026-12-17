import { describe, expect, it } from "vitest";
import { monthlyCost } from "./baseCost";

// Illustrative prices only; real prices will live in a sourced pricing table.
const price = { inputPerMTok: 3, outputPerMTok: 15 };

describe("monthlyCost", () => {
  it("multiplies requests by tokens and per-million prices", () => {
    // 100k requests * 1,000 input = 100M input tokens  -> 100 * $3  = $300
    // 100k requests *   200 output = 20M output tokens -> 20  * $15 = $300
    const cost = monthlyCost(
      { requestsPerMonth: 100_000, avgInputTokens: 1_000, avgOutputTokens: 200 },
      price,
    );
    expect(cost).toBeCloseTo(600, 6);
  });

  it("is zero when there is no traffic", () => {
    expect(
      monthlyCost({ requestsPerMonth: 0, avgInputTokens: 500, avgOutputTokens: 500 }, price),
    ).toBe(0);
  });

  it("rejects negative or non-numeric usage", () => {
    expect(() =>
      monthlyCost({ requestsPerMonth: -1, avgInputTokens: 10, avgOutputTokens: 10 }, price),
    ).toThrow(RangeError);
    expect(() =>
      monthlyCost({ requestsPerMonth: Number.NaN, avgInputTokens: 10, avgOutputTokens: 10 }, price),
    ).toThrow(RangeError);
  });
});
