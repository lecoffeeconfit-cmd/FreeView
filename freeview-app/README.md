# FreeView

FreeView is a browser-first Expo application for finding legally available free entertainment. The current release focuses on worldwide radio discovery, public-domain movie metadata, checked official television destinations, and a country-by-country time-zone explorer.

## Stack

- Expo SDK 58, Expo Router, TypeScript, React Native Web
- Expo Audio for radio playback and native background playback support
- Radio Browser for live station discovery
- IANA country and time-zone data for the country directory and world clock
- Internet Archive Advanced Search for movie metadata
- Optional Supabase Auth and Postgres schema, isolated from other projects
- Expo web SPA export for Cloudflare Workers static assets or Pages

## Start locally

Install dependencies with Node.js 22.13 or newer, then run:

```sh
cd freeview-app  # from the parent FreeView repository
npm ci
npm run typecheck
npm run web
```

Export a static browser build with:

```sh
npm run export:web
```

The generated site is written to `dist/`.

## Optional account sync

Guest discovery and local favorites work without an account. To enable sync, create a **dedicated FreeView Supabase project**, apply both SQL migrations in `supabase/migrations/` in chronological order, and set the project URL and public/publishable client key in `.env` using `.env.example` as a guide. Never add a service-role key to an `EXPO_PUBLIC_` variable or a browser bundle.

Enable only the OAuth providers configured for this project. For web OAuth, allow the deployed FreeView origin and `/auth/callback` in Supabase Auth redirect URLs. For native sign-in, register the `freeview://auth/callback` redirect. Account features are not active until those provider and redirect settings are verified. The signed-in Settings screen supports explicit favorites backup and merge/restore; history remains device-only. Backup replaces the previous snapshot.

Deploy `supabase/functions/delete-account` separately and set its `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `FREEVIEW_ALLOWED_ORIGINS` secrets in Supabase Edge Functions. The service-role key is server-only and must never be included in the Expo app or a browser bundle.

To bootstrap the first administrator, insert that user's exact Auth UUID into `public.admin_roles` through the dedicated project's trusted SQL console. Do not expose a service credential in this app.

## Current source and rights boundaries

- Radio Browser provides community-submitted directory metadata and stream URLs. Stream uptime, region access, and rights depend on each broadcaster.
- Movie search requires an Internet Archive `licenseurl` containing a public-domain marker. FreeView links to the item page and does not copy or retransmit the file.
- Explore lists all 249 ISO country and territory codes, including places with no current radio listing. Station results and counts come from Radio Browser and can be incomplete.
- The world clock lists the IANA time zones bundled with this build and applies daylight-saving rules through the device's `Intl` implementation.
- The official TV directory contains 16 reviewed destinations, including public TV, international news and free ad-supported services. Country, keyword, and category filtering is supported. Access varies by territory and provider; these are links, not 16 individual verified playable streams.
- FreeView links to external TV players and station sites. The optional live-caption studio processes explicitly shared tab audio through supported desktop browser speech recognition and translation models, without sending audio or transcripts to FreeView. Browser support, model availability, language coverage and accuracy vary. There is no in-app EPG or direct TV stream embed.
- The geographic globe uses public-domain Natural Earth 1:110m country boundaries and station-supplied coordinates, not satellite imagery. A list alternative and searchable IANA world clock remain available when directory requests or canvas rendering fail.
- Connection indicators summarize reported directory availability, bitrate and codec, plus browser playback startup and buffering for the active station. They do not measure country-wide network strength or speed.
- The privacy and terms screens describe the current build and flag the remaining legal review and verified support contact required before public launch.

## Hosting

The existing `wrangler.jsonc` config uses Workers static assets and SPA fallback. Expo exports one browser entry point so direct links such as `/country/JP`, `/station/<uuid>` and `/auth/callback` work with this routing. The export script also checks the manifest and favicon.

For the existing Git-connected Cloudflare Worker:

| Setting | Value |
| --- | --- |
| Root directory | `freeview-app` |
| Build command | `npm run export:web` |
| Deploy command | `npx wrangler deploy` |
| Static assets | `dist` |
| Node version | 22.17.0 or compatible newer Node 22 |

Run `npm ci`, `npm run typecheck` and `npm run export:web` from `freeview-app` first. Commit and push the changed files from the outer `FreeView` Git repository (the directory with the configured GitHub origin), not the nested local Git repository. Cloudflare will build from the configured branch. Keep Supabase's publishable credentials in build variables only if account features are desired; never use service-role credentials in the client. No live backend changes are required for guest use.

## Release checklist

- [x] Expo browser routes, sidebar and mobile navigation, guest library, country and world clock directory.
- [x] Radio directory, region/language filters, persistent player, volume, sleep timer, and playback diagnostic labels.
- [x] Interactive globe and station clusters, official TV destination filters, movie search/details, saved providers and places.
- [x] Browser caption studio and explicit per-account favorites backup code.
- [ ] Verify real playback, all external destinations, local guest persistence, caption permissions/models and responsive interactions on a live HTTPS origin.
- [ ] Configure a dedicated Supabase project, apply migrations, deploy deletion function, verify authentication and RLS, and validate backup/restore and admin permissions.
- [ ] Review provider rights and legal pages, add a verified support/takedown contact, and configure monitoring.
- [ ] Expand reviewed TV and movie coverage, authorized schedule data, direct video integrations where authorized, native iOS/Android build and store testing.

Do not connect the application to another product's database, Auth project, or provider credentials.
