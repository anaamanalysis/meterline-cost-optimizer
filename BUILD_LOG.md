# Build Log

## Day 1 — 2026-12-17
**Hours worked:** TODO (fill in honestly)
**Shipped today:** Next.js 16 + TypeScript + Tailwind project scaffold; Vitest with a first cost-maths function (`monthlyCost`) and 3 tests; GitHub Actions CI running lint, type-check and tests on every push to `main`; `.env.example` listing the secrets the app will need.
**Learned:** TODO (in your own words, e.g. how per-1M-token pricing turns into a monthly bill)
**Stuck on:** TODO (e.g. a dependency conflict between Vitest and the default `@types/node@20`, fixed by moving to `@types/node@24` to match Node 24)
**Tomorrow:** Collect current prices for 6 providers (flagship, mid-tier, smallest each) from official pricing pages into a typed pricing table and `PRICING_SOURCES.md`; start `MODEL_TIERS.md`. Message people for customer conversations.

## Day 2 — 2026-12-18
**Hours worked:** TODO
**Shipped today:** Price catalog for 6 providers (21 models, each with its official pricing URL and check date) and `PRICING_SOURCES.md`. Deterministic cost engine with 4 levers applied in order: downgrade → routing → caching → batch, with Meterline's 20% shown separately. 16 tests now, including one that proves lever savings add up exactly to the total saving (no double-counting).
**Learned:** TODO (your words. Ideas: why model choice must come before caching; that providers differ, e.g. Groq's batch discount does not stack with caching but Anthropic's does)
**Stuck on:** TODO (ideas: DeepSeek has no Batch API, so I used its 50% off-peak pricing instead; Groq hides Llama prices behind "Contact sales"; a test caught a bug where `monthlyCost` validated every field of the object, including the text id)
**Tomorrow:** Write `MODEL_TIERS.md` with a benchmark source for each tier placement; build the workload form (saved across reloads) and the results page with the lever chart; start the plain-English AI intake.
