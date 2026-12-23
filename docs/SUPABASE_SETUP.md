# Cloud Accounts, Live Friends & Cross-Device Sync Setup (Supabase Free Tier)

Twenty-Nine works out of the box in **Guest mode** (with P2P presence and invites). To enable **Google & Email login**, **persistent cloud Friends**, **instant Online/In-Lobby/In-Game presence**, and **live Phone ↔ Web game state sync**, connect a free [Supabase](https://supabase.com/) project (50,000 MAU free).

## 1. Create a Free Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and click **New project**.
2. Open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](../supabase/schema.sql), and click **Run**.

## 2. Enable Email & Google Sign-In
1. Go to **Authentication → Providers**:
   - **Email** is enabled by default.
   - To enable **Google**, toggle **Google** on and paste your Google Cloud OAuth Client ID & Secret.
2. Go to **Authentication → URL Configuration**:
   - **Site URL:** `https://mehad605.github.io/twenty-nine/`
   - **Redirect URLs:** add:
     - `https://mehad605.github.io/twenty-nine/`
     - `http://localhost:5173/`
     - `https://localhost/` *(used by Capacitor Android WebView)*

## 3. Add Your Public Keys (Local & GitHub Actions)
Copy your **Project URL** and **anon public key** from **Project Settings → API** (both are safe to ship in client builds—data access is enforced by Row-Level Security in `supabase/schema.sql`):

- **Local development:** copy `apps/web/.env.example` to `apps/web/.env` and fill in:
  ```env
  VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
  VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
  ```
- **GitHub Pages & Android APK Releases:** in your GitHub repo, go to **Settings → Secrets and variables → Actions → Variables** (or **Secrets**) and add:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

Both `.github/workflows/deploy-pages.yml` and `.github/workflows/release-apk.yml` automatically pick up these values during production builds.
