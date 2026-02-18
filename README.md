## Smart Bookmark App

A simple, private bookmark manager built with **Next.js (App Router)**, **Supabase** (Auth, Database, Realtime), and **Tailwind CSS**.

- **Auth**: Google or GitHub OAuth (no email/password)
- **Privacy**: Bookmarks are private per user (enforced with Supabase Row Level Security)
- **Realtime**: Bookmark list updates instantly across multiple tabs
- **Deploy**: Designed to run on Vercel

### Live Demo

- **Vercel URL**: [`https://smart-bookmark-nine-gamma.vercel.app/`](https://smart-bookmark-nine-gamma.vercel.app/)
- **GitHub Repo**: _add your public repo URL here_

---

### Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database & Auth**: Supabase
- **Realtime**: Supabase Realtime (Postgres changes)
- **Styling**: Tailwind CSS v4
- **Language**: TypeScript

---

### Features

- Sign in with **Google** or **GitHub** using Supabase Auth.
- Per-user, private bookmarks stored in a `bookmarks` table with RLS.
- Add bookmarks (title + URL); URL is normalized to include `https://` if missing.
- See your full bookmark list, ordered by most recent.
- Delete your own bookmarks.
- Realtime updates across browser tabs using Supabase Realtime.

---

### Local Development

#### 1. Install dependencies

```bash
npm install
```

#### 2. Supabase configuration

Create a Supabase project, then enable **at least one** OAuth provider:

**Redirect URLs (required for both):**  
**Authentication → URL Configuration → Redirect URLs** — add:
- `http://localhost:3000/auth/callback`
- `https://your-vercel-domain.vercel.app/auth/callback` (after deployment)

**Google:** **Authentication → Providers → Google** — turn ON, then in [Google Cloud Console](https://console.cloud.google.com/) create OAuth 2.0 credentials (Web application). Add authorized redirect URI: `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`. Paste Client ID and Client Secret into Supabase.

**GitHub:** **Authentication → Providers → GitHub** — turn ON, then in [GitHub Developer Settings](https://github.com/settings/developers) create an OAuth App. Homepage URL: `http://localhost:3000`, Authorization callback URL: `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`. Paste Client ID and Client Secret into Supabase.

Copy **Project URL** and **anon public key** from **Project Settings → API**.

Create `.env.local` with:

```bash
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

#### 3. Database schema & RLS

In the Supabase SQL editor, run:

```sql
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  url text not null,
  created_at timestamptz not null default now()
);

alter table public.bookmarks enable row level security;

create policy "Users can view their own bookmarks"
on public.bookmarks
for select
using (auth.uid() = user_id);

create policy "Users can insert their own bookmarks"
on public.bookmarks
for insert
with check (auth.uid() = user_id);

create policy "Users can delete their own bookmarks"
on public.bookmarks
for delete
using (auth.uid() = user_id);
```

Enable **Realtime** for the `bookmarks` table in the Supabase UI.

#### 4. Run locally

```bash
npm run dev
```

Visit `http://localhost:3000` and log in with Google.

---

### Deployment (Vercel)

1. Push the project to a **public GitHub repo**.
2. On Vercel, click **New Project** and import the GitHub repo.
3. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy and then:
   - Add the Vercel production URL as an authorized redirect URL in Supabase Google settings.
   - Update the **Live Demo** section above with:
     - The Vercel URL
     - The GitHub repo URL

---

### Problems I Ran Into & How I Solved Them

- **Getting Google/GitHub OAuth working end‑to‑end**  
  Initially I kept getting `{"code":400,"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}` when clicking “Continue with Google”. The fix was to **enable and fully configure the providers in Supabase** (Authentication → Providers → Google/GitHub) with the correct Client ID/Secret from Google Cloud / GitHub Developer Settings, and to use the Supabase‑provided callback URL `https://<PROJECT_REF>.supabase.co/auth/v1/callback` in those dashboards.

- **Exchanging the OAuth code for a session in the App Router**  
  Logging in redirected back to the app but there was no active session. I added an **auth callback route** at `app/auth/callback/route.ts` that reads the `code` query param and calls `supabase.auth.exchangeCodeForSession(code)` using a server‑side Supabase client from `@supabase/ssr`, then redirects back to `/`. This writes the session cookie on the server so the browser client can pick it up.

- **Making Supabase client work with Next.js 16 cookies**  
  Next.js 16 uses an **async `cookies()` API**, which broke the usual Supabase SSR client examples. I wrapped `cookies()` in an `async createClient()` helper (`src/lib/supabase/server.ts`) and wired its `cookies.getAll` / `cookies.setAll` to the Supabase `createServerClient`, catching errors where cookies can’t be set (e.g. some server component contexts).

- **Avoiding duplicate entries with Realtime + optimistic updates**  
  After I added optimistic UI updates (immediately inserting/deleting from local state) on top of Supabase Realtime, my own inserts started appearing **twice**: once from the optimistic update and once from the Realtime `INSERT` event. I fixed this by making the Realtime `INSERT` handler **skip** adding a bookmark if its `id` is already present in state.

- **Making the UI feel instant while still using Realtime**  
  Relying purely on Realtime made new bookmarks and deletions feel laggy. I changed the add/delete handlers to update React state **optimistically** (add/remove in memory right away) while still listening to Realtime to keep multiple tabs in sync and to reconcile any later changes from the database.

- **Adding simple pagination without complicating the data layer**  
  I wanted to show only three bookmarks per page without rewriting the Supabase queries. Instead of server‑side pagination, I kept fetching all of the user’s bookmarks and implemented **client‑side pagination**: a `BOOKMARKS_PER_PAGE` constant, `currentPage` state, and a `paginatedBookmarks` slice, along with Previous/Next buttons and a “Page X of Y” indicator.

---

### License

MIT
