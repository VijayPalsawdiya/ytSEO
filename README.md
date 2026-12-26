# ytSEO — Personal YouTube SEO workspace

A private, local-first React + Vite + TypeScript + Tailwind CSS dashboard. No custom backend, database server, paid API, or hosting required. The offline metadata studio and checklist work without credentials. Google APIs require internet and are subject to Google's applicable quotas and terms.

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
4. In ytSEO > Settings, enter the key. It is saved in this browser; clear the field to remove it. Alternatively, copy .env.example to .env.local and fill in VITE_YOUTUBE_API_KEY, then restart Vite. Browser-side values are visible to anyone with access to the local app and build.
5. In Keyword explorer, search a query. In Competitor research, enter an @handle, channel URL or UC channel ID. Trending loads the official videos.list mostPopular chart for the region/category. An unsupported chart produces a real API error.

The Google Cloud console is authoritative for your project's current quotas. Search calls are relatively quota-expensive. Repeated identical public requests use the IndexedDB cache for up to 15 minutes. Refresh explicitly bypasses the cache. No search volume or viral probability is fabricated.

## Configure Google OAuth for My channel

1. Enable **YouTube Analytics API** in the same Cloud project.
2. In Google Auth Platform, configure Branding, Audience (External if required), and Data Access. For personal testing, keep the app in Testing and add only your own Google account under Test users.
3. Create an OAuth client of type **Web application**, with **Authorized JavaScript origins** set to `http://localhost:5173` (add `http://127.0.0.1:5173` only if you actually open that origin). No redirect URI or client secret is required for this Google Identity Services token flow.
4. Add these requested scopes in Data Access:
   - https://www.googleapis.com/auth/userinfo.profile (shows your name and photo after login)
   - https://www.googleapis.com/auth/youtube.readonly
   - https://www.googleapis.com/auth/yt-analytics.readonly
5. Paste the client ID (ending in .apps.googleusercontent.com) in Settings, select Log in with Google, and choose your authorized account. Allow the requested read-only permissions. If the popup is blocked, allow popups for localhost and retry.
6. In My channel, select a date range and load the daily report. Recent reports may lag. The login is saved in this browser, survives a reload and expires after about 1 hour; log in again after that. Log out revokes the current token and clears the session. You can also revoke access in https://myaccount.google.com/permissions.
7. The user must own or manage the selected YouTube channel; a Google sign-in alone does not guarantee channel access. The access token, your name and photo URL are kept in localStorage until logout or expiry; analytics data is not stored.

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
- No external backend, telemetry, paid AI or public hosting. Google API requests and Google login use Google's infrastructure. YouTube thumbnails are loaded from their returned URLs.
- Public API cache uses IndexedDB with a 15-minute TTL, purged when the application starts and periodically while running. Clear it in Settings whenever desired (also before removing the app); browser storage remains on disk when the app is closed. Private analytics is not persistently cached.
- Browser localStorage contains the display name, OAuth client ID, region, and user-written draft. It also contains the API key and, while logged in, the short-lived access token with your name and photo URL. Avoid shared computers. Local browser/storage access is not multi-user authentication.
- Suggestions are offline templates designed for gaming content (not an LLM). Review every output for accuracy; use only relevant hashtags and avoid spam.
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
