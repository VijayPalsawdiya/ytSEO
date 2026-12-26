# ytSEO V2 — Hotfix
Apply to the existing V2 source (not V1). The ZIP contains only changed/new files, no credentials, package updates or deployment changes.

1. Make a backup / commit your existing changes.
2. Copy the ZIP's src/ and tests/ files into the existing project, preserving their paths. If you have made further changes in src/v2.tsx or src/ai.ts, compare and merge those files instead of blindly overwriting.
3. Stop any running Vite server, run npm test and npm run build, and start npm run dev.
4. Open Monetization with Google connected. It now fetches subscriber count on entry and Refresh triggers a fresh authorized request. The value appears in the input and both progress sections. API-derived data is kept separately in component state; manual Earn entry is preserved and selectable. Watch hours, Shorts views and uploads still require manual eligible values from Earn. Last fetch time is not necessarily when Google calculated the data.
5. Open AI content studio, enter a detailed actual scene and focus keyword, select Qwen 2.5 3B (recommended) or Qwen 2.5 1.5B (lighter), and Generate with AI. New model may require a substantial first download and adequate WebGPU memory. The existing WebLLM version handles both models. JSON/schema output is validated for title count, keyword inclusion, description shape, tags and hashtags; obviously malformed output falls back to a labeled template. No validation can ensure factual accuracy; always review the draft.
6. Select a title; edit title, description, tags and hashtags individually; Send to SEO checker now passes each field separately and preserves the generated focus keyword/format.
7. Run npm run deploy from your repository when satisfied. No new OAuth permissions, backend or paid API.

## Verification
- 30 unit tests passed (including seven hotfix cases).
- TypeScript and Vite production build passed.
- Headless Chromium smoke test passed, including mocked API subscriber count 285 → 301, the field and both tiers, preservation of the old manual entry, and transfer of all four metadata fields from offline output into the SEO checker. Original V2 smoke checks also passed.
- Actual Google API freshness and actual WebGPU model generation on your Mac remain unverified. The build still warns about the lazy-loaded WebLLM bundle (~6.16MB); the model weights download separately.
