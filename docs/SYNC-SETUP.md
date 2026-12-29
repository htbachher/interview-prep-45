# Turn on sync (about 10 minutes, free)

1. Create an account at [supabase.com](https://supabase.com) and a new project. Pick a region near you.
2. **SQL Editor** → paste all of [supabase/schema.sql](../supabase/schema.sql) → Run.
3. **Authentication → Users → Add user**: your email and a strong password, with "Auto confirm user" ticked. This is your login for the app.
4. In the **Authentication** sign-in settings, turn **off** "Allow new users to sign up", so nobody else can create an account.
5. Click **Connect** at the top of the project (or **Settings → API Keys**) and copy the **Project URL** and the **publishable key** (starts with `sb_publishable_`) into [src/lib/sync-config.ts](../src/lib/sync-config.ts). Do not use the older `anon` key, which Supabase is retiring, and never the `secret` / `service_role` key.
6. Push to `main`. When the site has redeployed, sign in under **How it works** on each device.

Supabase may move or rename these screens; the names above are what to look for.

**On the iPad:** open the site in Safari → Share → Add to Home Screen.

**How it behaves**
- Every change is saved on the device first, then sent within seconds. It works offline while the page is open and syncs when you are back online.
- If both devices changed different things, both changes are kept. If both changed the same field, the device that syncs last wins.
- Free Supabase projects can be paused after a period without use. If sync shows a problem after a long gap, check the project in the Supabase dashboard.
