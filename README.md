# Daylight

A responsive student task and streak tracker built with Vite, React, TypeScript, Tailwind CSS, Framer Motion, Lucide, and Supabase.

## Run locally

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase project's API settings.
3. In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql).
4. In Supabase **Authentication → Providers**, enable Google and add your Google OAuth client ID and secret.
5. In **Authentication → URL Configuration**, set the local development URL (usually `http://localhost:5173`) and the deployed site URL as allowed redirect URLs.
6. Run `npm install`, then `npm run dev`.

The app uses Supabase Auth for Google sign-in and Postgres for profiles, tasks, credits, and calendar logs. Completion, task creation/deletion, and daily streak calculations use database functions so each related update is applied transactionally. Row Level Security policies scope table access to the signed-in user.

For production, add the deployed domain to Supabase's allowed redirect URLs, configure Google OAuth's authorized origins and redirect URI using the callback URL shown by Supabase, deploy the Vite `dist` folder, and provide the two `VITE_SUPABASE_*` variables through the hosting provider's environment configuration. Never use a Supabase service-role key in the browser.
