# Trend Searcher

Every trend. One search. A product by Axonill.

## Run locally

```bash
npm install
npm run db:migrate:local   # creates the local waitlist table
npm run dev                # http://localhost:3000
```

Optional secrets go in `.dev.vars` (copy `.dev.vars.example`): `YOUTUBE_API_KEY`, `WAITLIST_ADMIN_TOKEN`.

See waitlist signups locally: `npm run waitlist:local`.

## Deploy (Cloudflare)

1. `npx wrangler d1 create trend-searcher` and paste the printed `database_id` into `wrangler.jsonc`.
2. `npm run db:migrate:remote`
3. Optional: `npx wrangler secret put YOUTUBE_API_KEY` and `npx wrangler secret put WAITLIST_ADMIN_TOKEN`.
4. `npm run cf:deploy`

To list signups on the live site: `GET /api/trend-searcher/waitlist` with `Authorization: Bearer <WAITLIST_ADMIN_TOKEN>`.
