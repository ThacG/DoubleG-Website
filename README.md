# DoubleG Studio

React, TypeScript (Vite transpilation), local fonts and CSS. The homepage, games, studio, seven AI crew profiles, roadmap, updates and Contract Rush run without an account. Contract Rush has 45 rolls. Save rolls and bank high scores on this device. Collect the targets with arrow keys, WASD or taps. Return to the lift, then bank or risk your score.

## Run and test

Use Node 22. Run `npm ci`, `npm test`, `npm run dev` and `npm run build`. Without the Supabase variables the website uses hash routes and a labelled, read-only dashboard with fictional sample data. Production uses clean URLs and Netlify SPA routing. The deployed function is required for the live dashboard.

## Deploy on a phone

1. In Netlify choose Add new project → Import an existing project → GitHub → ThacG/DoubleG-Website. Deploy main, repository root, npm run build, publish dist. netlify.toml also configures netlify/functions. Pick your permanent site name and copy its HTTPS URL.
2. Create a separate Supabase project. Under Authentication → URL Configuration set Site URL to your production origin. Allow exact redirects to /account and /reset-password on that origin, including https:// in both entries. Keep email verification enabled, enable manual identity linking and configure SMTP before opening email registration to the public.
3. Create a Discord Developer Portal application for web login. Copy the exact Discord callback from Supabase Authentication → Providers → Discord into Discord OAuth2 → Redirects. It normally looks like https://PROJECT.supabase.co/auth/v1/callback. Put the Discord client ID and client secret in Supabase and enable Discord. No bot invitation or permissions are needed. Complete sign-in or recovery with the same browser that started it.
4. [Enable the bridge](https://github.com/ThacG/AI-Game-Studio/blob/main/WEBSITE.md) in the existing Railway service. Use a new 64-character random hex secret from a password manager. Keep your existing volume, bot tokens and guild configuration. Verify /health returns ready=true.
5. Under Netlify Project configuration → Environment variables add the settings below for production. Keep secrets out of previews from untrusted branches, browser code, screenshots and Git. Trigger a production redeploy after changes.

| Name | Scope | Value |
|---|---|---|
| VITE_SUPABASE_URL | Builds and Functions | Supabase project URL |
| VITE_SUPABASE_ANON_KEY | Builds and Functions | Publishable key or legacy anon key |
| STUDIO_BRIDGE_URL | Functions | Railway HTTPS origin, no endpoint suffix |
| STUDIO_BRIDGE_SECRET | Functions | Same secret as Railway |

Never use a service-role key or Discord bot token here. Prefixing a secret with VITE_ exposes it publicly. Optional VITE_DISCORD_INVITE overrides the included invite.

## Live checks

- Open /crew/yuki directly, refresh, then sign in via Discord. Compare /account to Discord /rank and /access. Email users can link Discord after verification. Use /new on Discord for private support.
- Submit a test pitch in Community and look for it in Yuki's /queue. Only published polls can be voted on. Personal and staff views link to tickets in Discord. Case actions and ticket conversations stay there.
- Founder access follows OWNER_ID or FOUNDER_ROLE_ID. Support and moderator queues follow their V7 role assignments. Verify that a regular member cannot see /admin. Use a test server to try a setting, then compare in Discord. Changes to displayed ticket rules may need /setup_v7 to refresh panel text.
- AI usage counts the existing OpenAI ledger, including reservations and the 5% safety buffer. It does not query provider billing or include legacy traffic. Approvals here cover V7 requests. Financial grant creation and special cost approvals remain on Discord.
- 401 after login can indicate a mismatched bridge secret. A 403 can mean missing Discord linkage or membership. For 503 check Railway deploy logs, guild ownership, /health, the domain port and variable scopes. Refresh before retrying any write.
- To change domain, update Supabase site and redirect URLs. Keep the Supabase callback in Discord.

## More than one server

The existing bot service runs one guild per database. To add a separately provisioned V7 server with its own applications, volume, domain and secret, set the optional Functions-only secret STUDIO_EXTRA_SERVERS to a JSON array of objects with name, url and secret fields. Names are displayed to linked users. The picker lets them switch servers. The function only routes to configured endpoints and Yuki checks fresh membership on every request. Never point multiple guilds at the same SQLite database. Web changes are logged in Railway for 30 days with pruning on writes.

## Data flow

Supabase handles accounts and OAuth. The Netlify function verifies the session with Supabase, uses the linked Discord provider ID and passes that ID over HTTPS to Yuki. Browser-supplied user IDs are overwritten. The bridge authenticates Netlify, checks current guild and roles, and uses the existing V7 services and SQLite tables. The site stores no replica of the bot database. There is no automatic publishing to Roblox.
