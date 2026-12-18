import type { ModelPrice } from "./types";

/**
 * Every price here is copied from an official provider pricing page and is listed,
 * with its URL and check date, in PRICING_SOURCES.md. Update both together.
 */
const CHECKED = "2026-12-18";

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://aistudio.google.com/docs/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ = "https://console.groq.com/docs/models";

const openai = {
  provider: "openai",
  deferredMultiplier: 0.5,
  deferredKind: "batch",
  sourceUrl: OPENAI,
  checked: CHECKED,
} as const;

const anthropic = {
  provider: "anthropic",
  deferredMultiplier: 0.5,
  deferredKind: "batch",
  deferredStacksWithCache: true,
  sourceUrl: ANTHROPIC,
  checked: CHECKED,
} as const;

const google = {
  provider: "google",
  cacheWritePerMTok: null, // implicit caching: no write premium
  deferredMultiplier: 0.5,
  deferredKind: "batch",
  deferredStacksWithCache: true, // batch caching price is listed at 50% of standard caching
  sourceUrl: GOOGLE,
  checked: CHECKED,
} as const;

const mistral = {
  provider: "mistral",
  cacheWritePerMTok: null,
  deferredMultiplier: 0.5,
  deferredKind: "batch",
  deferredStacksWithCache: false, // not documented, so we do not assume it
  sourceUrl: MISTRAL,
  checked: CHECKED,
} as const;

const deepseek = {
  provider: "deepseek",
  cacheWritePerMTok: null, // cache misses are billed at the normal input price
  deferredMultiplier: 0.5, // off-peak rates are half of peak
  deferredKind: "off-peak",
  deferredStacksWithCache: true, // off-peak halves cache-hit price too
  sourceUrl: DEEPSEEK,
  checked: CHECKED,
} as const;

const groq = {
  provider: "groq",
  cacheWritePerMTok: null,
  deferredKind: "batch",
  deferredStacksWithCache: false, // "All batch tokens are billed at the 50% batch rate regardless of cache status"
  sourceUrl: GROQ,
  checked: CHECKED,
} as const;

export const MODELS: readonly ModelPrice[] = [
  // ── OpenAI ───────────────────────────────────────────────
  { ...openai, id: "gpt-6.3-astra", name: "GPT-6.3 Astra", size: "flagship",
    inputPerMTok: 8, outputPerMTok: 40, cacheReadPerMTok: 0.4, cacheWritePerMTok: 10,
    deferredStacksWithCache: true },
  { ...openai, id: "gpt-6.2-sol", name: "GPT-6.2 Sol", size: "mid",
    inputPerMTok: 2, outputPerMTok: 10, cacheReadPerMTok: 0.1, cacheWritePerMTok: null,
    deferredStacksWithCache: true },
  { ...openai, id: "gpt-6-luna", name: "GPT-6 Luna", size: "small",
    inputPerMTok: 0.1, outputPerMTok: 0.5, cacheReadPerMTok: 0.01, cacheWritePerMTok: null,
    deferredStacksWithCache: true },
  // Older OpenAI models many teams are still on ("we use GPT-4o").
  { ...openai, id: "gpt-5.5", name: "GPT-5.5", size: "flagship", legacy: true,
    inputPerMTok: 5, outputPerMTok: 30, cacheReadPerMTok: 0.5, cacheWritePerMTok: null,
    deferredStacksWithCache: true },
  { ...openai, id: "gpt-5.4-mini", name: "GPT-5.4 mini", size: "small", legacy: true,
    inputPerMTok: 0.75, outputPerMTok: 4.5, cacheReadPerMTok: 0.075, cacheWritePerMTok: null,
    deferredStacksWithCache: true },
  { ...openai, id: "gpt-4.1", name: "GPT-4.1", size: "flagship", legacy: true,
    inputPerMTok: 2, outputPerMTok: 8, cacheReadPerMTok: 0.5, cacheWritePerMTok: null,
    deferredStacksWithCache: false, notes: "No batch cached-input price listed." },
  { ...openai, id: "gpt-4o", name: "GPT-4o", size: "flagship", legacy: true,
    inputPerMTok: 2.5, outputPerMTok: 10, cacheReadPerMTok: 1.25, cacheWritePerMTok: null,
    deferredStacksWithCache: false, notes: "No batch cached-input price listed." },
  { ...openai, id: "gpt-4o-mini", name: "GPT-4o mini", size: "small", legacy: true,
    inputPerMTok: 0.15, outputPerMTok: 0.6, cacheReadPerMTok: 0.075, cacheWritePerMTok: null,
    deferredStacksWithCache: false, notes: "No batch cached-input price listed." },

  // ── Anthropic ────────────────────────────────────────────
  { ...anthropic, id: "claude-opus-5-5", name: "Claude Opus 5.5", size: "flagship",
    inputPerMTok: 4, outputPerMTok: 20, cacheReadPerMTok: 0.2, cacheWritePerMTok: 5 },
  { ...anthropic, id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", size: "mid",
    inputPerMTok: 2, outputPerMTok: 10, cacheReadPerMTok: 0.1, cacheWritePerMTok: 2.5 },
  { ...anthropic, id: "claude-haiku-5-5", name: "Claude Haiku 5.5", size: "small",
    inputPerMTok: 0.1, outputPerMTok: 0.5, cacheReadPerMTok: 0.01, cacheWritePerMTok: 0.125,
    longContext: { thresholdTokens: 100_000, multiplier: 5 },
    notes: "Prompts over 100K tokens pay 5x on every token category." },

  // ── Google ───────────────────────────────────────────────
  { ...google, id: "gemini-4-carbon", name: "Gemini 4 Carbon", size: "flagship",
    inputPerMTok: 4, outputPerMTok: 20, cacheReadPerMTok: 0.2 },
  { ...google, id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", size: "mid",
    inputPerMTok: 0.75, outputPerMTok: 3.75, cacheReadPerMTok: 0.075,
    notes: "Rises to $1.50 / $7.50 on 2027-01-01 per the pricing page." },
  { ...google, id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", size: "small",
    inputPerMTok: 0.3, outputPerMTok: 2.5, cacheReadPerMTok: 0.03 },

  // ── Mistral ──────────────────────────────────────────────
  { ...mistral, id: "mistral-large-4", name: "Mistral Large 4", size: "flagship",
    inputPerMTok: 0.7, outputPerMTok: 2.1, cacheReadPerMTok: 0.07 },
  { ...mistral, id: "mistral-small-4", name: "Mistral Small 4", size: "mid",
    inputPerMTok: 0.15, outputPerMTok: 0.6, cacheReadPerMTok: 0.015,
    notes: "Cached price not in table; docs say cached tokens are 10% of input unless listed." },
  { ...mistral, id: "ministral-3-3b", name: "Ministral 3 (3B)", size: "small",
    inputPerMTok: 0.1, outputPerMTok: 0.1, cacheReadPerMTok: 0.01,
    notes: "Cached price not in table; docs say cached tokens are 10% of input unless listed." },

  // ── DeepSeek (peak prices used as list price) ────────────
  { ...deepseek, id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", size: "flagship",
    inputPerMTok: 1.32, outputPerMTok: 3.96, cacheReadPerMTok: 0.044 },
  { ...deepseek, id: "deepseek-flash", name: "DeepSeek V4.1 Flash", size: "small",
    inputPerMTok: 0.3, outputPerMTok: 1.2, cacheReadPerMTok: 0.006 },

  // ── Groq (open-weight models) ────────────────────────────
  { ...groq, id: "gpt-oss-120b", name: "gpt-oss-120b (Groq)", size: "flagship",
    inputPerMTok: 0.33, outputPerMTok: 0.71, cacheReadPerMTok: 0.165, deferredMultiplier: 0.5 },
  { ...groq, id: "qwen3.8-27b", name: "Qwen 3.8 27B (Groq)", size: "mid",
    inputPerMTok: 0.8, outputPerMTok: 4, cacheReadPerMTok: null, deferredMultiplier: null,
    notes: "Preview model; not batch- or cache-eligible on Groq." },
  { ...groq, id: "gpt-oss-20b", name: "gpt-oss-20b (Groq)", size: "small",
    inputPerMTok: 0.17, outputPerMTok: 0.36, cacheReadPerMTok: 0.085, deferredMultiplier: 0.5 },
];

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelPrice {
  const model = BY_ID.get(id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}
