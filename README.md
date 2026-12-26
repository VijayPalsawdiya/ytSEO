# ytSEO V3 — Personal YouTube SEO workspace

A local-first React + Vite + TypeScript + Tailwind CSS dashboard. No custom backend, database server, paid API, or hosting required. The offline metadata studio and checklist work without credentials. Google APIs require internet and are subject to Google's applicable quotas and terms.

## Run on your Mac

1. Install Node.js 22.12+ or 24 LTS.
2. Unzip the project, open Terminal, and run:
   ~~~bash
   cd ytSEO
   npm ci
   npm run dev
   ~~~
3. Open **http://localhost:5173/ytSEO/**. Use the origin `http://localhost:5173` (without the path) for OAuth. The server binds to loopback, not the public network.
4. For production testing, run `npm run build` then `npm run preview`. Stop a running dev server before starting preview; both use port 5173.
5. Run tests with `npm test`.

## Configure public YouTube data

1. Create your own Google Cloud project at https://console.cloud.google.com/.
2. In APIs & Services > Library, enable **YouTube Data API v3**.
3. Create an API key in APIs & Services > Credentials. Add API restrictions for YouTube Data API v3 and a website restriction for localhost where supported (e.g. http://localhost:5173/* and http://127.0.0.1:5173/* if needed).
4. In ytSEO > Settings, enter the key. It is saved in this browser; clear the field to remove it. Alternatively, copy .env.example to .env.local and fill in VITE_YOUTUBE_API_KEY, then restart Vite. The environment API key is only used in development. Production requires entering the key in Settings; browser-side credentials are visible to someone with local browser access.
5. In Keyword explorer, search a query. In Competitor research, enter an @handle, channel URL or UC channel ID. Trending loads the official videos.list mostPopular chart for the region/category. An unsupported chart produces a real API error.

The Google Cloud console is authoritative for your project's current quotas. The current default quota is a separate 100 search.list calls/day and 10,000 units/day for other endpoints; check your project quota. Repeated identical public requests use the IndexedDB cache for up to 15 minutes. Refresh explicitly bypasses the cache. No search volume or viral probability is fabricated.

## Configure Google OAuth for My channel

1. Enable **YouTube Analytics API** in the same Cloud project.
2. In Google Auth Platform, configure Branding, Audience (External if required), and Data Access. For personal testing, keep the app in Testing and add only your own Google account under Test users.
3. Create an OAuth client of type **Web application**, with **Authorized JavaScript origins** set to `http://localhost:5173` (add `http://127.0.0.1:5173` only if you actually open that origin). No redirect URI or client secret is required for this Google Identity Services token flow.
4. Add these requested scopes in Data Access:
   - https://www.googleapis.com/auth/userinfo.profile (shows your name and photo after login)
   - https://www.googleapis.com/auth/youtube.readonly
   - https://www.googleapis.com/auth/yt-analytics.readonly
5. Paste the client ID (ending in .apps.googleusercontent.com) in Settings, select Log in with Google, and choose your authorized account. Allow the requested read-only permissions. If the popup is blocked, allow popups for localhost and retry.
6. In My channel, select a date range and load the daily report. Recent reports may lag. The login is saved in sessionStorage for this tab, survives reload within the tab and expires after about 1 hour; log in again after that. Log out revokes the current token and clears the session. You can also revoke access in https://myaccount.google.com/permissions.
7. The user must own or manage the selected YouTube channel; a Google sign-in alone does not guarantee channel access. The access token, your name and photo URL are kept in per-tab sessionStorage until logout or expiry; analytics data is not stored.

## What works
- Overview: links, current local draft score, setup status, keyword entry.
- Keyword explorer: offline text variations and real public search results via search.list + videos.list. Select region and sorting; copy or transfer suggested seed keywords to Content studio.
- Competitor research: official channel counts, recent uploads, video statistics and returned tags/descriptions.
- Trending videos: public regional/category mostPopular chart, not a prediction.
- Content studio: deterministic offline templates, three title options, editable description, comma-separated tags, lowercase hashtags, copy, and draft transfer.
- SEO checker: six transparent weighted checks on manually entered text, with local persistence. This is not YouTube ranking, and it never derives a score from API data.
- My channel: owner channel metadata, date-range daily analytics table and views chart through read-only OAuth.
- Settings: credentials, channel display name, region, clear cache/draft, log in/log out.

## Privacy and limitations
- No custom backend, telemetry or paid AI required. GitHub Pages is public hosting; only Google-authorized account data is protected. Google API requests and Google login use Google's infrastructure. YouTube thumbnails are loaded from their returned URLs.
- Public API cache uses IndexedDB with a 15-minute TTL, purged when the application starts and periodically while running. Clear it in Settings whenever desired (also before removing the app); browser storage remains on disk when the app is closed. Private analytics is not persistently cached.
- Browser localStorage contains the display name, OAuth client ID, region, and user-written draft. It also contains the API key. A short-lived access token with profile information is kept in sessionStorage for the tab; previous V1 localStorage tokens are cleared at startup. Avoid shared computers. Local browser/storage access is not multi-user authentication.
- The original suggestions are offline templates designed for gaming content. An optional separate AI studio uses WebLLM to run a small model locally. Review every output for accuracy; use only relevant hashtags and avoid spam.
- No purported official SEO score, exact keyword volume, competition estimates, CTR prediction, or automated video modifications. API credentials are required for actual Google integration and must be supplied by the owner.
- The local checklist's suggested lengths are heuristics, not YouTube ranking factors. YouTube tags character counting can differ from the approximate local count.
- This is an independent tool. YouTube Terms: https://www.youtube.com/t/terms. Developer policies: https://developers.google.com/youtube/terms/developer-policies/. Google privacy: https://policies.google.com/privacy.
- Official API docs: https://developers.google.com/youtube/v3 ; https://developers.google.com/youtube/analytics ; https://developers.google.com/identity/oauth2/web/guides/use-token-model .

## Structure
```
src/main.tsx     Dashboard, views, interactions and application state
src/style.css    Tailwind + original responsive dark theme
src/api.ts       YouTube Data/Analytics and Google Identity integration
src/cache.ts     IndexedDB response cache
src/seo.ts       Local metadata generation and checklist
src/*.test.ts    Unit tests
```

## V2 baseline
This archive is based on your uploaded modified project. Keep your existing repository and credentials; merge/copy these source, package and config files into it. Do not overwrite your current ignored .env files. They are intentionally absent here, as are .git, dist and node_modules.

- Advanced reports: official channel totals, daily data, content type (creatorContentType, not guessed), top videos, views and subscriber gains/losses by video, audience countries, retention by video ID and YouTube search terms. Each report uses a separate official query, with report-specific metrics and CSV export. Missing or privacy-suppressed data is not filled with invented values. The subscriber report does not calculate an unofficial conversion ratio.
- Monetization: manually enter eligible Earn-tab subscribers, watch hours, Shorts views and uploads. Both entry tiers are shown; official channel subscriber count can be fetched separately. Eligibility is not guaranteed.
- Competitor watchlist: user-entered notes and channel IDs saved locally; current official metadata refreshed manually. No background polling.
- Keywords: saved keywords/history, publication window, category and duration filters. Duration filter is not a Shorts classifier.
- Browser AI: WebLLM 0.2.89 is lazy-loaded on explicit Generate. Model files download from the library's configured model hosts and may consume substantial bandwidth/storage, with compatible WebGPU required. Inference is local; manually typed topic and instructions are the only prompt data. Small models may generate weak text. Existing offline templates remain available. Unload releases model memory; browser model caches can be managed in browser site settings.
- Thumbnail editor: local image import, cover/zoom, text, shade, placement, landscape/portrait canvas and PNG export.
- Calendar: saved local plans with edit/delete, status filter and transfer to original Content Studio. It does not actually schedule uploads.
- Upload time converter: date-aware IANA time zones, including DST gaps and ambiguity. Not a viewer-online forecast.
- Quota monitor: estimated network attempts by separate search/other/Analytics buckets, Pacific-day reset; not actual Google Cloud quota.
- New planning records are stored under ytseo:v2:* localStorage keys (existing IndexedDB cache unchanged). To delete all local data, clear the site's data using browser settings; sign out/revoke first to disconnect Google. Do not use shared browser profiles.
- Security: public build does not use the environment API key; enter it in Settings on the deployed site. OAuth client ID is public, never include a client secret. Existing V1 session token is removed and users need to reconnect once; subsequent reloads in the same tab preserve login.

### Deploy
Keep existing GitHub Pages /ytSEO/ base and gh-pages script. Run npm ci and npm test, then npm run build. Once you have reviewed the changes, run npm run deploy from your own repository. Do not commit credentials. The current production build is static; no service or server is required. Google OAuth scopes remain unchanged. The static asset for WebLLM is large but only loads if you choose AI generation.

### References
- https://developers.google.com/youtube/analytics/channel_reports
- https://developers.google.com/youtube/data/determine_quota_cost
- https://developers.google.com/youtube/terms/developer-policies
- https://support.google.com/youtube/answer/13429240
- https://webllm.mlc.ai/docs/user/get_started.html

### Verification
See TESTING.md for local checks and outstanding live integrations.

## V3 cumulative upgrade
See RELEASES.md for V2.2, V2.3 and V3.0 features, separate write authorization, upload limitations, and migration instructions. No need to install intermediate versions.
