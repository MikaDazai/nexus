# NEXUS

**One workspace. Everything connected.**

NEXUS is a personal workspace for everyday finance, work records, saved information and small utilities. This repository starts the product as a local-first Next.js app. The current browser build stores entries in `localStorage` on the device; it does not yet create accounts or sync data to Supabase.

## Current capabilities

- Responsive app shell with Dashboard, MoneyFlow, WorkTracker, WebScraper, QuickTools and Settings.
- English, Russian, Polish and Ukrainian interface strings in `messages/`.
- Light, dark and system theme settings, saved with the language preference.
- MoneyFlow income/expense entry, edits, deletion, search, type filtering, a monthly spending limit and CSV export. Amounts are kept as integer minor units in the browser.
- WorkTracker shift records, hours and hourly earnings. Each shift creates one linked MoneyFlow income entry; editing updates that entry and deleting the shift removes it.
- QuickTools calculator, browser-cryptographic password generator, notes and saved links, plus an exchange-rate lookup using the public open.er-api.com endpoint.
- Optional FastAPI scraper service for public HTML pages. It limits response size and time, rate limits requests, rejects non-public DNS results and does not follow redirects.
- Supabase schema migration with user-owned rows and row-level security policies, ready for a later authentication and database integration milestone.
- Editable privacy and terms drafts. They are not legal advice and need review before public launch.

## Technology

- Next.js App Router, React and TypeScript
- Custom CSS design tokens (no component or icon library)
- Supabase PostgreSQL migration files
- Python, FastAPI, HTTPX and BeautifulSoup for optional page metadata collection

## Run locally

1. Install Node.js 20.9 or newer.
2. From this folder, install dependencies and start Next.js:

   ```sh
   npm install
   npm run dev
   ```

3. Open `http://localhost:3000`.

The core local workspace does not need environment variables. Copy `.env.example` to `.env.local` only when configuring Supabase or the scraper endpoint. Never place service-role credentials in a browser environment variable.

### Optional scraper

From the project directory, create and activate a Python virtual environment, then install `scraper/requirements.txt` and run:

```sh
uvicorn scraper.main:app --reload --port 8000
```

Set `SCRAPER_ALLOWED_ORIGINS` to the exact local or deployed frontend origins. In the WebScraper page, use that service URL. The service does not crawl on a schedule, execute JavaScript, follow redirects, or bypass access controls. Run it behind suitable network controls before making it available beyond a trusted development environment.

## Supabase setup (database foundation)

The migration in `supabase/migrations/` creates the initial schema, user ownership columns, indexes and RLS policies. Configure a Supabase project and apply it with the Supabase CLI after reviewing the schema. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are placeholders in `.env.example`; the current UI does not yet authenticate users or read/write these tables. Registration, recovery, account deletion, and database-backed session persistence remain future work.

## Project map

```text
src/app/                 Next.js route, document metadata and theme stylesheet
src/components/          Workspace shell and module interfaces
src/i18n/                Language loading and translation lookup
src/lib/                 Shared data types, money and browser storage keys
messages/                English, Russian, Polish and Ukrainian strings
scraper/                 Optional FastAPI public-page metadata service
supabase/migrations/     PostgreSQL schema and row-level security
docs/                    Product notes and development milestones
```

The workspace UI owns presentation and browser state. Shared types in `src/lib/types.ts` describe records passed between modules. WorkTracker is the only module that creates a MoneyFlow transaction automatically, and it stores the shift ID on that transaction to make updates and deletion deterministic. A future database adapter should keep those relationships inside a transaction on the server.

## Add a module

1. Add the data types and validation rules to `src/lib/`.
2. Add interface strings with matching keys to all four `messages/*.json` files.
3. Add a module component in `src/components/` and connect it through `Page` and `Workspace` in `src/components/workspace.tsx`.
4. Persist user-owned records through the selected storage adapter, then add a Supabase migration and RLS policy before enabling multi-user use.
5. Document required environment variables and honest unavailable states for external services.

## Checks

Run `npm run typecheck`, `npm run lint`, and `npm run build` before a release. The first repository milestone still needs those checks run after dependencies are installed. Manual browser review is also needed for mobile breakpoints and the module flows.

## Privacy and release readiness

Browser storage is device-local and is not encrypted by NEXUS. Do not treat this prototype as a secure multi-user service. The included legal pages are editable drafts, not jurisdiction-specific compliance claims. Before a public release, implement and review authentication, server-side authorization, account lifecycle, data export/deletion against the database, backups, rate limits and production scraper egress restrictions.
