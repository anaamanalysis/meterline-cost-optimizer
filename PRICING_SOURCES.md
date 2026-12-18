# Pricing Sources

Every price used by the cost engine (`src/lib/pricing/catalog.ts`), with the official page it came from.
All prices are USD per 1M tokens, standard (synchronous) tier, short-context rates.

## OpenAI
- gpt-6.3-astra (flagship): input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-6.2-sol (mid): input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-6-luna (smallest): input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-5.5 (legacy): input $5 / output $30 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-5.4-mini (legacy): input $0.75 / output $4.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-4.1 (legacy): input $2 / output $8 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-4o (legacy): input $2.50 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-4o-mini (legacy): input $0.15 / output $0.60 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching: write $10 (gpt-6.3-astra, 30-min write; other models: no write price listed, billed as normal input) / read $0.40 (astra), $0.10 (sol), $0.01 (luna), $0.50 (gpt-5.5), $0.075 (gpt-5.4-mini), $0.50 (gpt-4.1), $1.25 (gpt-4o), $0.075 (gpt-4o-mini) per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Batch API: 50% off input and output — https://developers.openai.com/api/docs/pricing — checked 2026-12-18

## Anthropic
- claude-opus-5-5 (flagship): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- claude-sonnet-5-5 (mid): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- claude-haiku-5-5 (smallest): input $0.10 / output $0.50 per 1M tokens (prompts ≤100K tokens; 5x above) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching: write $5 / read $0.20 (Opus 5.5); write $2.50 / read $0.10 (Sonnet 5.5); write $0.125 / read $0.01 (Haiku 5.5) per 1M tokens, 5-minute cache — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Batch API: 50% off input and output — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18

## Google (Gemini)
- gemini-4-carbon (flagship): input $4 / output $20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- gemini-3.8-flash (mid): input $0.75 / output $3.75 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- gemini-3.5-flash-lite (smallest): input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- Prompt caching: write = normal input (implicit caching) / read $0.20 (Carbon), $0.075 (3.8 Flash), $0.03 (3.5 Flash-Lite) per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- Batch API: 50% off input and output — https://aistudio.google.com/docs/pricing — checked 2026-12-18

`https://ai.google.dev/gemini-api/docs/pricing` now redirects (301) to the AI Studio URL above.

## Mistral
- mistral-large-4 (flagship): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- mistral-small-4 (mid): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- ministral-3-3b (smallest): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Prompt caching: write = normal input / read $0.07 (Large 4, listed); $0.015 (Small 4) and $0.01 (Ministral 3B) derived from the documented default "10% of the model's standard input token price" — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-18
- Batch API: 50% off — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-18

## DeepSeek
- deepseek-v4-pro (flagship): input $1.32 / output $3.96 per 1M tokens (peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- deepseek-flash (smallest): input $0.30 / output $1.20 per 1M tokens (peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- Prompt caching: write = normal input (cache miss) / read $0.044 (V4 Pro), $0.006 (Flash) per 1M tokens (peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- Off-peak: all rates 50% off outside 01:00–04:00 and 06:00–10:00 UTC on weekdays — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18

## Groq (open-weight models)
- gpt-oss-120b (flagship): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
- qwen3.8-27b (mid, preview): input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
- gpt-oss-20b (smallest): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
- Prompt caching: write = normal input / read 50% of input ($0.165 for 120b, $0.085 for 20b) per 1M tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-18
- Batch API: 50% off; does not stack with caching — https://console.groq.com/docs/batch — checked 2026-12-18

## Judgement calls

- **DeepSeek has only two models** (V4 Pro and V4.1 Flash), so it has no mid-tier. We list both.
- **DeepSeek has no Batch API.** Its half-price off-peak window plays the same role (traffic that can wait), so the engine's "batch" lever uses off-peak pricing for DeepSeek and labels it that way.
- **DeepSeek list price = peak price.** This is conservative: we never assume a user already runs off-peak.
- **Groq lists Llama 3.3 70B and Llama 3.1 8B as "Contact sales"**, with no public price. Every price must trace to a page, so the open-weight provider uses OpenAI's open-weight gpt-oss models and Qwen 3.8 27B, which have public prices.
- **Mistral's marketing FAQ quotes Large at $0.50 / $1.50**, which conflicts with the docs pricing table ($0.70 / $2.10). We use the docs table, the more specific and higher (conservative) figure.
- **Gemini 3.8 Flash rises to $1.50 / $7.50 on 2027-01-01.** We use the price in force on the check date. Re-check after 1 January.
- **Long-context surcharges** are modelled only where the page gives an exact rule (Claude Haiku 5.5: 5x above 100K-token prompts). OpenAI's long-context rates (above 272K input tokens) are not modelled; the engine warns instead.
- **Regional/data-residency surcharges** (+10% at OpenAI, Anthropic and Mistral) and fast/priority tiers are out of scope.
