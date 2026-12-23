# MetroNest | AI Apartment Hunting Dashboard

Find and compare rental apartments using budget, location, commute, and amenities. MetroNest ranks listings with transparent weighted scoring, highlights cost trade-offs and potential red flags, and links back to the source.

**[Live application](https://metronest-gyd3.onrender.com)** · [Private walkthrough (owner-only)](https://metronest-rental-workspace.beefyaria32.chatgpt.site)

## Features
- Budget, city, furnishing, bedroom and neighborhood filters
- Side-by-side comparisons, monthly and move-in cost estimates
- Evidence-based ranking: price 35%, commute 30%, amenities 20%, area 15%; unavailable factors are excluded
- Optional AI evidence prioritization and Google Routes commute estimates
- Saved shortlist, CSV export, source-linked listing import

## Tech stack
Next.js · React · Node.js · PostgreSQL · Groq (or OpenAI) · Google Routes API · Docker · Render

## Run & deploy
```bash
npm ci
npm test
npm run dev
```
Configure server-only variables in `.env.local` or Render Environment:
- `DATABASE_URL`: PostgreSQL connection URI; initialize `db/schema.sql`
- `GROQ_API_KEY`: optional Groq AI; default model `openai/gpt-oss-20b`
- `GOOGLE_MAPS_API_KEY`: optional Google Routes API

Import an authorized JSON listing file with `node --env-file=.env.local db/import.mjs authorized-listings.json`. Deploy via included Dockerfile or Render blueprint. Never commit credentials.

**Data & readiness:** Live mode starts empty unless authorized data is imported. The private preview shows dated, source-linked listings, not a continuously refreshed feed. No demo listings are bundled in production. Render deployment, PostgreSQL connection and Groq evidence prioritization verified. The database is currently empty; add a source-linked listing to try the workflow. Square Yards integration is prepared but disabled pending public-display permission; Google Routes verification, and production-grade authentication/monitoring remain pending.

## Screenshots
Actual captures from the private preview (dated listing snapshots, not live availability).

![Dashboard](docs/screenshots/01-dashboard.jpg)
![Evidence ranking](docs/screenshots/02-evidence-ranking.jpg)
![Apartment comparison](docs/screenshots/03-apartment-comparison.jpg)
![Listing import](docs/screenshots/04-add-listing.jpg)

### Optional live property search
The [Square Yards MCP connector](https://sy-mcp.squareyards.com/docs) supports on-demand Indian rental search. MetroNest's adapter is disabled until public-display permission is confirmed. If permission is granted, set the server-only variable `SQUARE_YARDS_PUBLIC_DISPLAY_AUTHORIZED=true` and redeploy. Results are requested on demand, validated for price and provider listing URL, and not saved to the shared database. No API key is required by the connector; live connectivity and result schema still require verification. See `docs/PROVIDER.md`.
