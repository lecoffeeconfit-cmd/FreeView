# FreeView

FreeView is a browser-first Expo application for finding legally available free entertainment. The current release focuses on worldwide radio discovery, public-domain movie metadata, checked official television destinations, and a country-by-country time-zone explorer.

## Stack

- Expo SDK 58, Expo Router, TypeScript, React Native Web
- Expo Audio for radio playback and native background playback support
- Radio Browser for live station discovery
- IANA country and time-zone data for the country directory and world clock
- Internet Archive Advanced Search for movie metadata
- Optional Supabase Auth and Postgres schema, isolated from other projects
- Static Expo web export for Cloudflare Pages or another static host

## Start locally

Install dependencies with Node.js 22.13 or newer, then run:

```sh
npm install
npm run web
```

Export a static browser build with:

```sh
npm run export:web
```

The generated site is written to `dist/`.

## Optional account sync

Guest discovery and local favorites work without an account. To enable sync, create a **dedicated FreeView Supabase project**, apply `supabase/migrations/20261130000100_freeview_schema.sql`, and set the project URL and public/publishable client key in `.env` using `.env.example` as a guide. Never add a service-role key to an `EXPO_PUBLIC_` variable or a browser bundle.

Enable only the OAuth providers configured for this project. For web OAuth, allow the deployed FreeView origin and `/auth/callback` in Supabase Auth redirect URLs. For native sign-in, register the `freeview://auth/callback` redirect. Account sync is not active until those provider and redirect settings are verified.

Deploy `supabase/functions/delete-account` separately and set its `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `FREEVIEW_ALLOWED_ORIGINS` secrets in Supabase Edge Functions. The service-role key is server-only and must never be included in the Expo app or a browser bundle.

To bootstrap the first administrator, insert that user's exact Auth UUID into `public.admin_roles` through the dedicated project's trusted SQL console. Do not expose a service credential in this app.

## Current source and rights boundaries

- Radio Browser provides community-submitted directory metadata and stream URLs. Stream uptime, region access, and rights depend on each broadcaster.
- Movie search requires an Internet Archive `licenseurl` containing a public-domain marker. FreeView links to the item page and does not copy or retransmit the file.
- Explore lists all 249 ISO country and territory codes, including places with no current radio listing. Station results and counts come from Radio Browser and can be incomplete.
- The world clock lists the IANA time zones bundled with this build and applies daylight-saving rules through the device's `Intl` implementation.
- The official TV directory currently includes NASA+, PBS SoCal, Al Jazeera English, FRANCE 24, DW, and NHK WORLD-JAPAN. PBS live access is local to supported broadcast areas; other providers can vary by country.
- FreeView links to external TV players and station sites. Caption tracks and translated subtitles work only when the broadcaster provides them; FreeView does not currently create live captions or translate third-party streams. There is no EPG or direct TV stream embed.
- The privacy and terms screens describe the current build and flag the remaining legal review and verified support contact required before public launch.

## Hosting

This project exports to `dist/`, matching `.openai/hosting.json`. Deploy that folder to Cloudflare Pages or a configured private FreeView Site. Do not connect the application to another product's database, Auth project, or provider credentials.
