# FreeView

FreeView is a browser-first Expo application for finding legally available free entertainment. The initial release focuses on working radio discovery, public-domain movie metadata, and direct links to official television providers.

## Stack

- Expo SDK 58, Expo Router, TypeScript, React Native Web
- Expo Audio for radio playback and native background playback support
- Radio Browser for live station discovery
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
- Live TV currently includes NASA+ and PBS SoCal official destinations. PBS live access is local to supported broadcast areas. Add further channels only after checking official viewing rights, regional availability, and provider terms.
- The public TV directory is intentionally small; there is no EPG, direct TV stream embed, or movie playback inside FreeView yet.
- The privacy and terms screens describe the current build and flag the remaining legal review and verified support contact required before public launch.

## Hosting

This project exports to `dist/`, matching `.openai/hosting.json`. Deploy that folder to Cloudflare Pages or a configured private FreeView Site. Do not connect the application to another product's database, Auth project, or provider credentials.
