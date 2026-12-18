import { describe, expect, it } from "vitest";
import { MODELS, getModel } from "./catalog";

describe("pricing catalog", () => {
  it("has a sourced, dated, positive price for every model", () => {
    for (const m of MODELS) {
      expect(m.sourceUrl, m.id).toMatch(/^https:\/\//);
      expect(m.checked, m.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(m.inputPerMTok, m.id).toBeGreaterThan(0);
      expect(m.outputPerMTok, m.id).toBeGreaterThan(0);
      if (m.cacheReadPerMTok !== null) {
        expect(m.cacheReadPerMTok, m.id).toBeLessThan(m.inputPerMTok);
      }
    }
  });

  it("covers all six required providers with unique ids", () => {
    const providers = new Set(MODELS.map((m) => m.provider));
    expect([...providers].sort()).toEqual(
      ["anthropic", "deepseek", "google", "groq", "mistral", "openai"],
    );
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
    expect(() => getModel("does-not-exist")).toThrow();
  });
});
