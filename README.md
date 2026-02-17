## Smart Bookmark App

A simple, private bookmark manager built with **Next.js (App Router)**, **Supabase** (Auth, Database, Realtime), and **Tailwind CSS**.

- **Auth**: Google or GitHub OAuth (no email/password)
- **Privacy**: Bookmarks are private per user (enforced with Supabase Row Level Security)
- **Realtime**: Bookmark list updates instantly across multiple tabs
- **Deploy**: Designed to run on Vercel

### Live Demo

- **Vercel URL**: _add your deployed URL here (e.g. `https://smart-bookmark-app.vercel.app`)_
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

- **Handling the React Compiler prompt in create-next-app**  
  The latest `create-next-app` asks whether to enable React Compiler, which would normally block non-interactive execution. Passing the `--no-react-compiler` and `--yes` flags to `create-next-app` makes the scaffold fully non-interactive and avoids the prompt.

- **Keeping bookmarks private per user**  
  Merely filtering by `user_id` in the frontend is not enough. I added **Row Level Security** policies on the `bookmarks` table so Supabase itself enforces that `auth.uid() = user_id` for `select`, `insert`, and `delete`, which prevents cross-user access even if someone tampers with the client.

- **Receiving realtime updates only for the current user's data**  
  Subscribing to all changes on the `bookmarks` table could leak information about other users. The realtime channel uses a `filter: 'user_id=eq.${user.id}'` so only events for the authenticated user are delivered, and RLS adds an additional server-side safety net.

- **Managing auth state in the Next.js App Router**  
  Auth and Supabase client calls must run on the client side to avoid `window`-related errors. The home page is a `"use client"` component that initializes Supabase auth via `supabase.auth.getSession()` and `onAuthStateChange`, and it clears in-memory bookmarks on logout so the UI always reflects the correct user.

---

### License

MIT
