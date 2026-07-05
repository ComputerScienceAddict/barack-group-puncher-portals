# Supabase setup

1. Open **Supabase Dashboard → SQL Editor → New Query**.
2. Paste the full Barack Group Puncher schema SQL (companies, profiles, RLS, `clock_in`, `clock_out`, views).
3. Click **Run**.
4. Create your first Auth user in **Authentication → Users**.
5. Run the bootstrap example at the bottom of the schema to create the company, owner membership, and optional work site.

## App environment

Copy `.env.local.example` to `.env.local` and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Optional: `NEXT_PUBLIC_COMPANY_ID` if a user belongs to multiple companies

## Auth redirect URL

In Supabase **Authentication → URL Configuration**, add:

- Site URL: `http://localhost:3000` (or your deployed URL)
- Redirect URL: `http://localhost:3000/auth/callback`

## How the app uses the schema

| Page | Supabase surface |
|------|------------------|
| Worker | `v_worker_current_status`, `work_sites`, RPC `clock_in` / `clock_out` |
| Admin | `v_time_entries_export` |
| Auth | Supabase Auth email/password |

Set **`profiles.portal_role`** to `worker` or `admin` (lowercase) in Supabase Table Editor. A trigger syncs that to `company_members.role`. Run `supabase/profiles_portal_role.sql` after the main schema.
