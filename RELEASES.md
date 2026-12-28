# ytSEO V3 cumulative release

This release includes V2.2, V2.3 and V3.0, built on the uploaded V2 project and the subscriber/AI hotfix. It does not require sequential installations. Your existing React/Vite/TypeScript/Tailwind workflow, /ytSEO/ GitHub Pages base, IndexedDB API cache, OAuth read-only login, and local data keys remain intact. If you made changes on your Mac after applying the hotfix, merge these files against your current repository rather than overwrite your work.

## V2.2 — AI creator studio
- Existing improved Qwen 2.5 3B / 1.5B models and validated structured metadata retained.
- Presets for gaming moments, walkthroughs and tutorials; save personal default instructions.
- AI Creative Lab: Shorts hooks, thumbnail text ideas, comment replies, short script outlines, content ideas, title rewrites; editable output and copy.
- Explicit offline template fallback if AI is unavailable; no cloud inference.
- Save accepted metadata into a local draft library; search, reopen, copy and delete it.

## V2.3 — Thumbnail and planning
- 16:9 and 9:16 thumbnail editor; image pan/zoom, shade, text size/position/color, optional corner badge; export PNG or JPEG; side-by-side comparison with a reduced current preview. No claim to official thumbnail A/B testing.
- Local month calendar plus existing list, status, edit and delete; export ICS with floating device-local times; no automatic upload/scheduling from calendar.
- Existing date-aware upload time converter (DST), not a viewer-online prediction.

## V3.0 — Channel manager
- Default login remains read-only. Channel Manager loads owned channels and uploads, paginated; video ID lookup.
- To enable changes, explicitly grant https://www.googleapis.com/auth/youtube.force-ssl in the Channel Manager. Add this scope in Google Cloud Auth Platform → Data Access if necessary, keep the existing read-only scopes and test user. The write token is held in the manager page's memory, discarded on disable, expiry or leaving page. Disabling discards the token; revoke the Google grant through Google account permissions. The manager verifies that the selected channel belongs to the normal login and the write token authorizes that single channel.
- Metadata edits: title, description, tags; optional import of current SEO draft. Fetches fresh video before update, compares ETag, preserves category and returned language fields, does not update other parts. No deletes or bulk changes.
- Thumbnail update: PNG/JPEG, conservative 2 MiB limit; YouTube may reject unsupported types/channels.
- Comments: load top-level comments, draft a reply, send individually after explicit confirmation.
- Playlist list/create and add selected owned videos. No deletion or bulk write.
- Schedule an existing private video only if it has never been published; require a future time and explicit confirmation. The API may reject scheduling. Do not use time in the past (YouTube may publish immediately).
- Experimental direct browser private upload: resumable-session initiation then a single PUT with the selected file; title, description, category and audience/synthetic-content disclosure. User confirms rights and privacy. No background/retry/resume-across-reload; if CORS, network, authorization or Google project restrictions prevent this, use official YouTube Studio. A failed upload may have reached YouTube; check Studio before retrying. No live upload was performed for testing.
- Estimated quota now separates video upload attempts, search calls, analytics calls and other read/write units. Google's Console is authoritative.
- Backup/restore selected local user-created inputs only; no credentials/tokens, API responses, model data or quota logs. Restoring overwrites only keys in the valid backup; user confirms first.
- Installable static PWA shell: production build creates versioned service worker. After first online load, local tools can work offline; external API requests, OAuth, model downloads are not service-worker cached. Browser support varies. GitHub Pages remains public; OAuth protects account data, not the website.

## Run/upgrade
1. Back up or commit code. Extract this source zip into a separate folder first. Compare and merge into your existing repository; keep .git, ignored local .env files and credentials. No credentials, dependencies or built dist are included.
2. npm ci
3. npm test
4. npm run build
5. npm run dev (or npm run preview to test PWA on production build).
6. Test with your existing API settings. For V3 writes only, add youtube.force-ssl to Google Cloud Data Access and grant it separately. Only authorize your intended channel.
7. When ready, npm run deploy from your local repo. No changes were pushed/deployed by the assistant.

## Documentation
- https://developers.google.com/youtube/data/reference/rest/v3/videos/update
- https://developers.google.com/youtube/data/reference/rest/v3/videos/insert
- https://developers.google.com/youtube/data/guides/using_resumable_upload_protocol
- https://developers.google.com/youtube/data/reference/rest/v3/thumbnails/set
- https://developers.google.com/youtube/data/determine_quota_cost
- https://developers.google.com/youtube/terms/developer-policies
- https://webllm.mlc.ai/docs/user/api_reference.html

Official API responses and personal creative drafts remain separate. UI does not invent search volume, views, virality scores or CTR. All YouTube writes require confirmation and are sent only by user interactions, never automatically.

## V3.0.1 — AI metadata hotfix
- Separates hashtags and title fragments from pasted video topics; supplies cleaner, non-repeating local metadata.
- Browser model now retries once after a malformed/rejected response, with a reason-specific correction prompt.
- Accepts natural variations of the focus phrase and removes hashtags from titles, while retaining unrelated-topic, duplicate-title and unsupported-number checks. These checks are heuristic, not factual verification.
- Use a short focus keyword (e.g. GTA 6) and a specific actual scene. No credential/configuration or storage migration.

## V3.0.2 — AI recovery and diagnostics
- Replaces all-or-nothing validation in the AI Studio with per-field recovery. Scene-based title variants do not have to repeat the focus keyword.
- Retries only missing fields (or missing title slots) using unconstrained generation; accepts JSON or clearly labeled plain text on retry.
- Preserves accepted AI fields, fills missing fields with explicitly labeled templates, and displays field-level provenance.
- Expand Generation details to inspect actual model text, model ID, finish reason, and validation notes. Copy diagnostics deliberately after reviewing them; nothing is sent automatically.
- Corrects fallback scene selection when a pasted title ends in its own focus keyword (e.g. the tiger attack example).
- No OAuth, API key, cache, or dependency changes. Local models can still produce incorrect content, and heuristic validation does not prove factual accuracy.

## V3.0.3 — AI and SEO checklist synchronization
- AI prompts now request the complete focus phrase in the title, opening description, tags and hashtags without discarding useful natural variants.
- Default-on Auto-optimize for SEO checklist applies transparent local text edits to AI and template drafts. Disable it to get the unoptimized output.
- Preview the actual checklist score for each title option before sending it to the SEO Checker; the highest scoring option is selected automatically. Use Optimize all titles & metadata after manual edits.
- SEO Checker has an Optimize metadata button for existing drafts. Its original scoring rules have not changed.
- Optimization preserves the user focus phrase, existing scene and description, deduplicates tags and hashtags, and respects title, description and tag limits. Extremely long or missing focus phrases are left for user review; a 100/100 result is not promised for every draft.
- A 100/100 score only means the local structural checklist passes, not official YouTube SEO, factual accuracy, ranking, or predicted views. Check AI claims and relevance before publishing.
- No changes to OAuth, API credentials, local storage, external services or dependencies.

## V3.1.0 — Simplified workspace
- 20 pages reduced to 12. No saved data is moved or deleted; local storage keys are unchanged.
- Merged: Competitor research + Watchlist → Competitors; My channel + Advanced reports → My channel; AI content studio + AI creative lab → Content studio; SEO checker + Draft library → SEO checker; Settings + API quota monitor + Backup → Settings; Upload time planner → Content calendar.
- Channel manager is now Video editor: edit title, description and tags, and reply to comments. Video upload, playlists, scheduling and thumbnail upload to YouTube were removed; use YouTube Studio.
- Removed the original template-only Content studio (offline templates remain in Content studio), an unused AI parser and HOTFIX.md.
- Daily reports now chart every day in the range instead of the first 50.
