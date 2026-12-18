import { describe, expect, it } from "vitest";
import type { ModelPrice } from "@/lib/pricing/types";
import { ASSUMPTIONS, analyseLine, analyseWorkload, costPerRequest, type Catalog } from "./engine";
import type { WorkloadLine } from "./types";

// Fixture models with round numbers so expected values can be worked out by hand.
const base = { checked: "2026-12-18", sourceUrl: "https://example.com/pricing", deferredKind: "batch" } as const;

const big: ModelPrice = {
  ...base, id: "big", name: "Big", provider: "anthropic", size: "flagship",
  inputPerMTok: 10, outputPerMTok: 50, cacheReadPerMTok: 1, cacheWritePerMTok: 12.5,
  deferredMultiplier: 0.5, deferredStacksWithCache: true,
};
const mid: ModelPrice = {
  ...base, id: "mid", name: "Mid", provider: "openai", size: "mid",
  inputPerMTok: 2, outputPerMTok: 10, cacheReadPerMTok: 0.2, cacheWritePerMTok: null,
  deferredMultiplier: 0.5, deferredStacksWithCache: true,
};
const small: ModelPrice = {
  ...base, id: "small", name: "Small", provider: "groq", size: "small",
  inputPerMTok: 0.5, outputPerMTok: 1, cacheReadPerMTok: 0.05, cacheWritePerMTok: null,
  deferredMultiplier: 0.5, deferredStacksWithCache: false,
};
const legacyCheap: ModelPrice = {
  ...big, id: "legacy-cheap", name: "Legacy Cheap", legacy: true, inputPerMTok: 0.01, outputPerMTok: 0.01,
};

const catalog: Catalog = {
  models: [big, mid, small, legacyCheap],
  tiers: {
    big: { chat: 1 },
    mid: { chat: 2 },
    small: { chat: 3 },
    "legacy-cheap": { chat: 1 },
  },
};

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    modelId: "big",
    requestsPerMonth: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0,
    deferrableShare: 0,
    ...overrides,
  };
}

const noLevers = { caching: false, deferring: false };

describe("analyseLine", () => {
  it("prices the current setup from list per-token prices", () => {
    // 100k × (2,000 × $10 + 500 × $50) / 1M = $4,500
    expect(analyseLine(line(), catalog).currentCost).toBeCloseTo(4_500, 6);
  });

  it("downgrades to the cheapest non-legacy model that meets the quality bar", () => {
    const result = analyseLine(line({ quality: "good_enough" }), catalog);
    expect(result.recommended.id).toBe("mid");
    // Mid: 100k × (2,000 × $2 + 500 × $10) / 1M = $900, so the downgrade saves $3,600.
    expect(result.steps[0]).toMatchObject({ lever: "downgrade", applied: true });
    expect(result.steps[0].saving).toBeCloseTo(3_600, 6);
    expect(result.options.map((o) => o.model.id)).toEqual(["mid", "big"]);
  });

  it("never recommends a lower tier when the user must stay frontier", () => {
    const result = analyseLine(line({ quality: "frontier" }), catalog);
    expect(result.recommended.id).toBe("big");
    expect(result.steps[0].applied).toBe(false);
    expect(result.options.every((o) => o.tier === 1)).toBe(true);
  });

  it("routes the assumed easy share to the cheapest working model", () => {
    const result = analyseLine(line({ quality: "frontier" }), catalog);
    const share = ASSUMPTIONS.routingEasyShare;
    // Small costs $150/month for this line.
    const expected = (1 - share) * 4_500 + share * 150;
    expect(result.steps[1]).toMatchObject({ lever: "routing", applied: true });
    expect(result.steps[1].costAfter).toBeCloseTo(expected, 6);
  });

  it("does not double-count: lever savings add up exactly to the total saving", () => {
    const l = line({ avgInputTokens: 4_000, cachedPrefixShare: 0.5, deferrableShare: 0.5 });
    const result = analyseLine(l, catalog);
    const leverTotal = result.steps.reduce((acc, s) => acc + s.saving, 0);
    expect(leverTotal).toBeCloseTo(result.currentCost - result.optimizedCost, 6);
    expect(result.steps.every((s) => s.applied)).toBe(true);

    // Caching is priced on the post-routing mix (Mid + Small), NOT on the replaced Big model.
    const share = ASSUMPTIONS.routingEasyShare;
    const cacheSavingPerRequest = (m: ModelPrice) =>
      costPerRequest(m, l, noLevers) - costPerRequest(m, l, { caching: true, deferring: false });
    const expectedCaching =
      ((1 - share) * cacheSavingPerRequest(mid) + share * cacheSavingPerRequest(small)) *
      l.requestsPerMonth;
    expect(result.steps[2].saving).toBeCloseTo(expectedCaching, 6);
    expect(result.steps[2].saving).toBeLessThan(cacheSavingPerRequest(big) * l.requestsPerMonth);
  });

  it("skips caching when the repeated prefix is below the cache minimum", () => {
    // 2,000 × 0.4 = 800 tokens < 1,024
    const result = analyseLine(line({ cachedPrefixShare: 0.4 }), catalog);
    expect(result.steps[2]).toMatchObject({ lever: "caching", applied: false, saving: 0 });
  });

  it("rejects shares outside 0–1 and negative volumes", () => {
    expect(() => analyseLine(line({ cachedPrefixShare: 1.2 }), catalog)).toThrow(RangeError);
    expect(() => analyseLine(line({ requestsPerMonth: -5 }), catalog)).toThrow(RangeError);
  });
});

describe("costPerRequest", () => {
  it("applies the batch discount on top of caching when the provider stacks them", () => {
    const l = line({ deferrableShare: 0.5 });
    const normal = costPerRequest(mid, l, noLevers);
    // Half the requests at full price, half at 50% off: 0.75 × normal.
    expect(costPerRequest(mid, l, { caching: false, deferring: true })).toBeCloseTo(0.75 * normal, 12);
  });

  it("uses the better of batch or cache, not both, when the provider does not stack them", () => {
    const l = line({ avgInputTokens: 4_000, cachedPrefixShare: 0.5, deferrableShare: 0.5 });
    // Uncached: 4,000 × $0.5/M + 500 × $1/M = $0.0025
    // Cached:   2,000 × $0.5/M + 2,000 × (0.9 × $0.05 + 0.1 × $0.5)/M + $0.0005 = $0.00169
    // Deferred request pays min($0.0025 × 0.5, $0.00169) = $0.00125
    // Blend: 0.5 × 0.00169 + 0.5 × 0.00125 = $0.00147
    expect(costPerRequest(small, l, { caching: true, deferring: true })).toBeCloseTo(0.00147, 10);
  });
});

describe("analyseWorkload", () => {
  it("totals lines, reports Meterline's 20% separately and flags low savings honestly", () => {
    const report = analyseWorkload(
      [line({ modelId: "small", quality: "cheapest", requestsPerMonth: 1_000 })],
      catalog,
    );
    expect(report.monthlySavings).toBeCloseTo(0, 9);
    expect(report.savingsBand).toBe("low");
    expect(report.meterlineExtraMonthly).toBeCloseTo(report.optimizedMonthly * 0.2, 9);
    expect(report.lines[0].reason).toMatch(/already the cheapest/);
  });

  it("sums savings by lever across lines and annualises them", () => {
    const report = analyseWorkload(
      [line(), line({ id: "l2", quality: "frontier", deferrableShare: 1 })],
      catalog,
    );
    const byLever = Object.values(report.savingsByLever).reduce((a, b) => a + b, 0);
    expect(byLever).toBeCloseTo(report.monthlySavings, 6);
    expect(report.annualSavings).toBeCloseTo(report.monthlySavings * 12, 6);
    expect(report.savingsBand).toBe("high");
  });
});
