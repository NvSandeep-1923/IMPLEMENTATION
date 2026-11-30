# TrafficConnect — AI-powered urban mobility

Premium citizen-facing traffic intelligence web application for Indian metropolitan cities, based on the supplied TrafficConnect DPR.

## Stack
React 19, TypeScript, Vite, Tailwind CSS, Recharts, Lucide, current TomTom Maps SDK for JavaScript, Supabase Auth/Postgres/Realtime, Vercel Functions, GitHub Actions.

## Current implementation
- Public premium landing page and responsive glass-style workspace.
- Citizen email/password sign-up and sign-in using Supabase Auth when configured.
- Authenticated workspace routes; preview mode when Supabase is not configured.
- Metro city selector with Chennai, Mumbai, Delhi, Bengaluru, Hyderabad, Kolkata and Pune.
- Dashboard with explicitly illustrative metrics, sample corridor cards and sample incidents.
- Current TomTom JavaScript SDK package with traffic flow and incident module setup.
- Server-side API boundaries for health, traffic incident lookup and routing.
- Additive PostgreSQL schema for profiles, preferences, journeys, traffic alerts, alert states, city snapshots and route recommendations, with RLS.
- GitHub Actions quality workflow and Vercel SPA/function configuration.

## Not yet production-complete
GPS trip telemetry, persisted journey lifecycle, full alternative-route comparison, alert read/dismiss flows, Realtime subscriptions, historical dashboard analytics, AI model-backed forecasts and the citizen AI assistant are still staged as follow-on implementation work. Sample dashboard numbers and incident details are illustrative; they are not live traffic observations.

## Local setup
Use Node.js 22.12+ and npm 11+. Run `npm install`, copy `.env.example` to `.env`, configure Supabase public settings and run `npm run dev`.

## Environment
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`: browser-visible public URL and publishable/anon key. Never put the service-role key in a VITE variable.
- `VITE_TOMTOM_MAP_KEY`: browser map SDK key; restrict origins and API permissions.
- `TOMTOM_API_KEY`: server-only key for Vercel Functions.
- `AI_PROVIDER_API_KEY`: optional server-only AI credential after selecting a provider.

## Supabase
Apply `supabase/migrations/202611300001_initial_schema.sql` using the Supabase SQL Editor or migration workflow. RLS is enabled for each created public table. Enable Realtime publication only for tables where client subscriptions are implemented.

## TomTom
The app uses `@tomtom-org/maps-sdk`. Configure a browser-restricted key for the map and a separate server-only key for protected API requests. Provider quota and key permissions apply.

## Vercel
Project name: `trafficconnect`. Framework Vite, build command `npm run build`, output directory `dist`, Node.js 22.12+. Connect GitHub repository `NvSandeep-1923/IMPLEMENTATION` for automatic deployment on pushes to `main`, then configure the environment variables.

## Release checklist
Before public metropolitan use: complete remaining journey/alert/AI modules; configure real provider feeds; complete security/privacy/consent review; test mobile accessibility, performance and load; configure error monitoring, backups and operational incident response.

## Additional implemented services
- `/api/traffic/sync`: verifies a Supabase user session, fetches current TomTom incidents and upserts them into `traffic_alerts` using a server-only service key.
- `/api/traffic/snapshots`: verifies a Supabase session, samples a small set of named metro corridors from TomTom flow data, and stores time-stamped snapshots.
- `/api/assistant`: verifies the citizen session and sends a bounded conversation plus current traffic context to a configured OpenAI-compatible chat-completions endpoint. It does not invent traffic data when the feed is unavailable.

Server-only configuration required: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `TOMTOM_API_KEY`, `AI_PROVIDER_API_KEY`, `AI_PROVIDER_BASE_URL` and `AI_MODEL`. Browser variables are `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_TOMTOM_MAP_KEY`.
