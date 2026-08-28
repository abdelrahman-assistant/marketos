This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Post-reminder cron (run once in SQL Editor)

The scheduled-post reminder (`src/app/api/cron/post-reminder/route.ts`) runs every 5
minutes via Supabase Cron and calls the existing `createNotification()` for content whose
`planned_at` is 25–35 minutes out.

Migrations are committed to git, so the cron's secret is **not** stored in a migration
(migration `0063` only enables the `pg_cron` / `pg_net` extensions). Register the job
**manually, once**, in the Supabase SQL Editor (or against your linked project):

```sql
-- Prereqs already applied by migration 0063: pg_cron + pg_net extensions.

-- IMPORTANT: replace YOUR_CRON_SECRET and [APP_URL] below before running.
-- YOUR_CRON_SECRET must equal the CRON_SECRET env var in the Next.js app.
SELECT cron.schedule(
  'post-reminders',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://[APP_URL]/api/cron/post-reminder',
    headers := json_build_object(
      'x-cron-secret', 'YOUR_CRON_SECRET',
      'Content-Type', 'application/json'
    )::jsonb
  )
  $$
);

-- Verify it registered:
SELECT jobname, schedule FROM cron.job WHERE jobname = 'post-reminders';
-- Remove if needed:
SELECT cron.unschedule('post-reminders');
```

Do **not** commit the real `YOUR_CRON_SECRET` — paste it directly in the SQL Editor.

Required env vars (gitignored `.env.local`, plus your deploy platform):
- `CRON_SECRET` — same value as above (route returns `401` unless it matches)
- `APP_URL` — your production app base URL

Local smoke test (no need to wait for cron):
```bash
curl -i -X POST -H "x-cron-secret: $CRON_SECRET" http://localhost:3000/api/cron/post-reminder
```
