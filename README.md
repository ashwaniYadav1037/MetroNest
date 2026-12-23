# MetroNest | AI Apartment Hunting Dashboard

Find and compare rental apartments using budget, location, commute, and amenities. MetroNest ranks listings with transparent weighted scoring, highlights cost trade-offs and potential red flags, and links back to the source.

**[Working preview (owner-only)](https://metronest-rental-workspace.beefyaria32.chatgpt.site)** · Public server deployment pending.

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

**Data & readiness:** Live mode starts empty unless authorized data is imported. The private preview shows dated, source-linked listings, not a continuously refreshed feed. No demo listings are bundled in production. Live database and AI integration still need credential verification; public production requires a licensed feed, authentication and monitoring.

## Screenshots
Actual captures from the private preview (dated listing snapshots, not live availability).

![Dashboard](docs/screenshots/01-dashboard.jpg)
![Evidence ranking](docs/screenshots/02-evidence-ranking.jpg)
![Apartment comparison](docs/screenshots/03-apartment-comparison.jpg)
![Listing import](docs/screenshots/04-add-listing.jpg)
