# WeRateTea

A small private app for rating chai, matcha, and bubble tea across shops, with per-tea-type rating dimensions you can extend without code changes.

Stack: Next.js 14 (App Router) · TypeScript · Tailwind · Supabase (Postgres + Auth) · Google Maps & Places.

---

## 1. Local setup

```bash
npm install
cp .env.example .env.local
```

Fill in the values in `.env.local` after the next two sections.

```bash
npm run dev
```

The app runs at http://localhost:3000.

---

## 2. Supabase setup (~5 min)

1. Create a free project at https://supabase.com.
2. In **Project Settings → API**, copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Open **SQL Editor → New query** and run, in order:
   - `supabase/migrations/0001_init.sql`
   - `supabase/seed.sql`
4. Configure Google sign-in:
   - **Authentication → Providers → Google**: enable it.
   - You'll need an OAuth client ID + secret from Google Cloud Console (next section). Paste them here.
   - In **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` for dev (and add your production URL later).

The schema includes Row Level Security: any signed-in user can read everything and create new shops/teas/ratings, but can only edit/delete their own ratings. `tea_types` and `rating_dimensions` are read-only to clients — change them via the SQL editor.

---

## 3. Google Cloud setup (Maps + OAuth, ~10 min)

You need one Google Cloud project that hosts both your OAuth client (for Supabase Google sign-in) and your Maps/Places API key.

**Enable APIs:** in https://console.cloud.google.com → APIs & Services → Enable:
- Maps JavaScript API
- Places API

**Create the Maps API key:**
- APIs & Services → Credentials → Create credentials → API key.
- Restrict it: Application restrictions → HTTP referrers; add `http://localhost:3000/*` and your production domain.
- Paste it into `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.

**Create the OAuth client (for Supabase auth):**
- APIs & Services → Credentials → Create credentials → OAuth client ID → Web application.
- Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback` (Supabase shows this exact URL on the Google provider page).
- Copy client ID + secret into Supabase's Google provider config (the secret stays in Supabase's dashboard — it never goes into this repo or `.env.local`).

---

## 4. Allowlist your friends

Set `ALLOWED_EMAILS` in `.env.local` (and on Vercel) to a comma-separated list:

```
ALLOWED_EMAILS=lily@example.com,friend1@example.com,friend2@example.com
```

The middleware checks this on every request. Anyone signing in with a non-listed Google account is bounced back to `/login?denied=1`.

Leave `ALLOWED_EMAILS` empty during initial testing if you want any signed-in user through.

---

## 5. Deploy to Vercel

1. Push this repo to GitHub.
2. https://vercel.com → Import Project → select the repo.
3. Add the same env vars from `.env.local` to the Vercel project.
4. Deploy. Add the production URL to:
   - Supabase Auth → URL Configuration (Site URL + redirect URLs)
   - Google Cloud → API key referrer restrictions
   - Google OAuth client → authorized JavaScript origins (if needed)

---

## 6. Adding new rating dimensions later

Dimensions are data, not code. To add one (say "ice clarity" for bubble tea):

```sql
insert into rating_dimensions (tea_type_id, name, slug, display_order)
select id, 'Ice clarity', 'ice-clarity', 6
from tea_types where slug = 'bubble-tea';
```

The rating form will pick it up on next load. To retire one without losing history, set `active = false` instead of deleting.

To add a whole new tea type:

```sql
insert into tea_types (name, slug) values ('Hojicha', 'hojicha');
```

Then add its dimensions the same way.

---

## Project layout

```
app/
  layout.tsx, page.tsx          home (recent ratings)
  login/                        Google sign-in page
  auth/                         OAuth callback + sign-out
  rate/                         new rating form
  teas/, teas/[id]/             list + detail with averages
  shops/                        map view
  admin/dimensions/             read-only admin view
components/
  Nav.tsx
  RatingForm.tsx                dynamic form per tea type
  ShopAutocomplete.tsx          Google Places + manual fallback
  MapView.tsx                   Google Map of rated shops
  DimensionAdmin.tsx
lib/
  supabase/{client,server,middleware}.ts
  types.ts
supabase/
  migrations/0001_init.sql
  seed.sql
middleware.ts                   session refresh + allowlist gate
```

---

## Costs (small group usage)

- Supabase free tier: comfortably covers this.
- Vercel hobby tier: free.
- Google Maps + Places: $200/mo free credit, far more than a handful of users will use.
