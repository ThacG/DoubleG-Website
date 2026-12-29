# Website after V6

## Game words · 30 December 2026

- New function `words`. Roblox game servers send counts of words the game does not know with their own key. It checks key, size and shape and passes them to Yuki. GET lists only what founders approved, cached for five minutes.
- Mission Control has a Words tab with totals, the last seven days and Plan, Built, Hide and Reset. The Lab page shows the planned and built words, and nothing while there are none.
- Tested the Vite build and 34 Node tests, five of them new. The tab and the list were not checked in a signed-in browser. No player names or IDs pass through.
- Operator steps: deploy AI-Game-Studio with words12 first. Set `GAME_WORDS_KEY` in Netlify to a random value of at least 32 characters, not the bridge secret. Save the same value as the Roblox secret `WordsKey` for the domain doubleg.cc and allow HTTP requests in the experience.

## Mobile navigation hotfix

Restored label-width links and moved the underline inside the padded row. Build and Node tests passed. No setup. Verify on Android.

## V6.1 · 22 December 2026

- Production Lab check confirmed Catch to Rescue and menu dismissal. Follow-up reads the full multi-part label for assistive technology.

- Music attempts playback on load, respects saved mute and volume and retries blocked playback on interaction. Added page fallbacks, animated mobile navigation, account categories and sound panel motion. All 32 selectors use the shared themed picker with keyboard controls, viewport positioning and reduced motion support.
- Tested the Vite build, 29 Node tests and simulated browser interactions with mock audio and account data. Checked blocked startup recovery, theme, Lab, ticket category form data, bot selection and navigation.
- No configuration changes. Refresh an existing tab. Mobile browsers may require a tap before audible playback. Check physical Android and Safari touch behaviour and audio after deployment. Prototype V2 remains separate.

## V6 · 22 December 2026

- Mission Control, worker inspection, tasks and proposal review, build evidence, published milestones, event scheduling, ticket assignment, policy controls, settings search, original portrait interactions, account controls and route splitting.
- Contract Lab adds solo and blind party drafts, shares and PNG cards, local favourites, requests and weekly entries. Contract Chaos remains separate. English only. No character redraws or new audio generation.
- Tested production build, 28 web tests including 100,000 catalogue cases, simulated DOM flows for Lab, founder screens, crew, dashboard and arcade. The Playwright script requires Chromium and was not run here. Keep existing variables. See [phone checks](V6.md).
- Verify actual Android and Safari behaviour, live guild access, paid integrations and sustained traffic. Full account deletion requires operator review. Facial rigging and live action multiplayer races remain open.

## Dashboard navigation · 22 December 2026

- Grouped destinations by account, arcade, community, server and studio permissions. Dashboard now opens Overview. Existing overview links still work. Bot settings has a dedicated route and mobile picker.
- Checked production build, website tests and simulated member, delegated staff and founder flows. No configuration changes. Verify touch behaviour on real devices.

## Homepage trailer · 22 December 2026

- Added a 45-second concept trailer beside the development badge. The MP4 loads on demand and pauses site audio while open. Verified the build, 27 tests and MP4 decoding. No configuration needed. Check fullscreen playback on physical phones.

## Custom crew voices · 22 December 2026

- Replaced all 24 library recordings with the studio's saved voices for Atlas, Nova, Mira, Echo, Sage and Isla. Studio Radio and the game use the same files. Yuki, scripts, music and effects are unchanged.
- Verified the cast manifest, MP3 decoding, web tests, production build and mobile-width playback. Reload once for the updated player. No server setup or runtime voice API is needed. Collect listening feedback on pronunciation and balance.

## Delivered in V5 · 22 December 2026

- Seven animated crew mascots, Studio Radio with captions, four clips per character, six music loops and eight cues in public/audio. The existing Yuki voice and six library voices were used. The countdown is synthesised locally. See audio-v5.json for provenance. No runtime ElevenLabs requests or API keys.
- Sound starts off. Use the speaker menu to adjust three channels. Added Frost shift, lift doors, motion preferences, pointer parallax and a four-tap local golden egg. Crew expression changes are stylised, not phoneme tracking.
- Contract Chaos shares V10 rules with Railway. Added supplies, sweep warnings, a rotating weekly team goal, GG payouts, two titles, streak tracking and asynchronous daily score comparisons with mutual friends. Dashboard usage bars, heartbeats and selected progress fields refresh every minute on visible pages outside play.
- Tested 27 web tests, a production build, simulated access and login flows and Chromium on Home, Crew and Contracts. Check mobile Safari audio, real devices and the first live weekly settlement. After deployment refresh open tabs, turn on sound and use /setup_server and /onboard in Discord for reward roles and guides. No new Netlify variables.

## Delivered in V4 · 22 December 2026

- Responsive per-server console for V9 bots, scoped staff access, bot status, before and after previews, guarded undo, role retries and 1/7/30-day AI usage estimates. Existing V8 controls remain available.
- Private inbox with Discord DM opt-in, private playtest applications and decisions, bug ticket attachments, searchable cases and ideas, published roadmap filters with voting via Community, and progress for existing daily and weekly challenges.
- Security centre with authenticator support, server-side checks, remote sign-out, optional session history SQL and branded security notification template. Added the install manifest, offline notice and public status page. Fixed the Meet Yuki button and dark-theme contrast.
- Production build and automated relay tests, plus simulated browser flows for founders, delegated support, ordinary members and authentication. [V4 setup](V4.md) covers manual Supabase steps and deployment checks. Real authenticator, SMTP, Discord delivery and device testing remain open.

## Next beta checks

- Verify production SMTP, mobile autofill, Discord account linking, password recovery and membership changes with test accounts. Exercise iOS Safari, Android Chrome and desktop keyboard controls on real devices.
- Playtest fairness and readability across the 30,000 combinations. Spawn and replay checks cannot guarantee that every layout is fun. Tune the credit economy, accessibility, audio, collision cues, touch ergonomics and difficulty with players.
- Measure split bundle performance and expand automated browser integration coverage. Keep verified runs tied to the same engine version as the server.

## Community and staff

- Expand historical search, uptime charts and date ranges. Extend erasure and export to all account providers.
- Expand the ticket inbox after privacy review. Conversations, full transcripts, destructive actions currently use Discord. Staff role grants stay there. Extend guarded per-bot undo to whole-studio snapshots with separate approval.
- Consider full character rigs, more dialogue and live multiplayer races. Current races compare daily scores asynchronously.
- Add Roblox verification, in-game entitlements and secure fulfilment only after the game backend exists. GG has no cash or Robux value. No automated release to Roblox is enabled.
