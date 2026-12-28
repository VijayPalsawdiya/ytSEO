# V2 verification

- npm ci, followed by npm install @mlc-ai/web-llm@0.2.89 (exact pin): succeeded.
- npm test: 23 passing, 0 failing (12 existing and 11 new).
- npm run build: passed TypeScript and Vite production build.
- Browser: separate headless Chromium binary; original system Chromium was incomplete.
- Browser smoke test passed: desktop navigation, manual monetization threshold, calendar create/edit/delete and persistence, DST-aware upload converter, thumbnail portrait canvas and PNG download, AI studio offline fallback, keyword save, quota screen, unsigned analytics state, mocked authenticated analytics report, mocked competitor addition, mobile navigation.
- No real Google account/key was used. The supplied credentials and compiled assets were excluded. Live OAuth, channel/report data availability and AI model download/WebGPU inference were not verified. Use your existing Settings configuration and test these on your Mac; V2 clears the old localStorage session and requires one reconnect.
- Build warns about the lazy WebLLM bundle (~6.16 MB, ~2.18 MB gzip). Main JS ~312 KB, ~96 KB gzip. Model data is downloaded separately only on explicit use.
- Browser smoke test script is included under tests/browser-smoke.py; optional Python Playwright + Chromium required. Run against a local development server with YTSEO_URL and optionally CHROMIUM_PATH, e.g. python tests/browser-smoke.py. All Google requests in this script are mocked; its data is not part of the production app. Use a fresh local browser context.

# V3 cumulative release verification
- npm test: 47/47 passing (original + V2 hotfix + 17 new tests).
- npm run build: passed TypeScript, Vite, and generated PWA service worker.
- Production headless Chromium: existing V2 + hotfix regression suite passed (subscriber sync, SEO field transfer, calendar CRUD/retained values, time conversion, thumbnail PNG export, saved keywords, analytics/watchlist mocks, mobile navigation).
- V3 production browser smoke suite passed: creative lab offline template, monthly calendar + ICS download, thumbnail comparison/JPEG export, draft library, JSON backup export, mocked read-only/write permission gating, real UI confirmation with MOCK metadata PUT, and offline reload retaining local calendar. All Google calls in tests mocked.
- New unit checks: owner channel verification, fresh ETag, writable snippet preservation, scheduling constraints, upload session URL validation, private upload body, comment reply body, playlist creation/add, thumbnail media validation, backup allowlist, creative template, calendar export and quota accounting.
- Live Google write permissions, publishing schedules, comments, playlists, thumbnail and file upload not exercised with a real account. Browser upload is experimental and may fail due to CORS/account/project restrictions. No real operations performed. WebGPU model inference also unverified on user's Mac.
- Production static shell was verified offline. Actual OS/browser installation UI was not tested.
- WebLLM remains lazy-loaded (~6.16 MB library JS, ~2.18 MB gzip); model weights download separately. No new package dependencies.

# V3.0.1 metadata hotfix
- 50/50 unit tests passed, including screenshot-style pasted headline/hashtags, relaxed natural keyword variations and long distinct titles.
- TypeScript and Vite/PWA production build passed with the existing lazy WebLLM chunk size warning.
- Both production browser smoke suites passed; the original suite now tests screenshot-style template output and transfer into the SEO checker.
- Actual WebGPU model inference and the retry on the user's Mac remain unverified; local templates are not AI.

# V3.0.2 AI recovery
- 57/57 unit tests pass, including 7 new mocked-inference tests: exact tiger-attack screenshot input, duplicate title recovery, partial provenance, JSON fences and comma-separated fields, grammar failure, labeled plaintext retry, and preserving the scene in the fallback.
- TypeScript / Vite build tested; live WebGPU inference on the user's Mac remains unverified. Browser executable unavailable in this environment, so V3.0.2 browser smoke was not rerun.

# V3.0.3 SEO alignment
- 63/63 unit tests passed, including six new tests for the exact screenshot (45/100 to 100/100), each title's score/transfer, length and hashtag limits, blank or impossible focus, offline template, and mocked AI pipeline.
- Original audit criteria/weights are unchanged. The test uses actual text and actual local audit, not a mocked score.
- TypeScript and Vite production build tested. Browser smoke/live Mac WebGPU inference not rerun in this environment.
