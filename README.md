# Barack Group Puncher

Employee clock-in / clock-out with GPS capture, Supabase Auth, geofence-ready worksites, and Excel export.

## Pages

- `/` — Portal selector
- `/login` — Supabase Auth sign-in
- `/worker` — Worker punch station (RPC `clock_in` / `clock_out`)
- `/admin` — Admin shift records and Excel export (`v_time_entries_export`)

## Setup

### 1. Database

Run the Supabase schema in **SQL Editor**. See [supabase/README.md](./supabase/README.md).

### 2. Environment

```bash
cp .env.local.example .env.local
```

Set your Supabase project URL and anon key.

### 3. Run locally

```bash
npm install
npm run dev
```

Worker and admin portals require sign-in. Middleware redirects unauthenticated users to `/login`.

## Worker flow

1. Sign in with a Supabase Auth account linked to an active `company_members` row.
2. Press **Clock In** or **Clock Out**.
3. Browser requests GPS; the app calls `clock_in` or `clock_out` RPC with coordinates.
4. Optional work site selection enables geofence verification.

## Admin flow

1. Sign in as owner, admin, or manager.
2. Review shifts from `v_time_entries_export`.
3. Search, filter by status, and export filtered rows to `.xlsx`.

## Tech

- Next.js App Router
- Supabase Auth + Postgres + PostGIS
- Row Level Security
- Tailwind CSS
- SheetJS `xlsx`

## Location note

Geolocation works on `localhost` during testing. Production requires HTTPS and user location permission.
