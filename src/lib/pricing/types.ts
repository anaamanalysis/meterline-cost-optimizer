export type ProviderId = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq";

/** Where the model sits in its provider's own line-up. */
export type SizeClass = "flagship" | "mid" | "small";

export interface ModelPrice {
  id: string;
  provider: ProviderId;
  name: string;
  size: SizeClass;
  /** Older model a user may still be on. Selectable as "current", never recommended. */
  legacy?: boolean;

  /** USD per 1M tokens, standard (synchronous) tier. */
  inputPerMTok: number;
  outputPerMTok: number;

  /** USD per 1M cached input tokens read. null = provider has no prompt caching for this model. */
  cacheReadPerMTok: number | null;
  /** USD per 1M tokens written to cache. null = writes billed at normal input price. */
  cacheWritePerMTok: number | null;

  /** Price multiplier for traffic that can wait (e.g. 0.5 = 50% off). null = not offered. */
  deferredMultiplier: number | null;
  /** What the "can wait" discount is called at this provider. */
  deferredKind: "batch" | "off-peak";
  /** Whether the deferred discount also applies on top of cache-read prices. */
  deferredStacksWithCache: boolean;

  /** Optional surcharge for long prompts, e.g. Haiku 5.5 is 5x above 100K tokens. */
  longContext?: { thresholdTokens: number; multiplier: number };

  /** Official pricing page this row was copied from. */
  sourceUrl: string;
  /** YYYY-MM-DD the price was checked. */
  checked: string;
  notes?: string;
}
