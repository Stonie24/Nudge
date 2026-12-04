# Nudge Roadmap

## v0.1 — Foundation ✅
- [x] Homepage
- [x] GitHub repo + stack decision (Expo, Supabase, TanStack Query, NativeWind)
- [x] Expo project scaffold
- [x] Supabase project + tasks table + RLS
- [x] User auth (email + password, sign up, sign in, sign out)
- [x] Basic task CRUD (add, complete, delete)
- [x] Tags with colors (presets + custom, synced to Supabase)
- [x] Daily board (recurring tasks + schedule from backlog)
- [x] All tasks screen (search, filter, sort, grouped by tag)
- [x] Settings screen (account info, stats, sign out)
- [x] Responsive layout (list on mobile, kanban on desktop)

## v0.21 — Polish & experience ✅
- [x] Add tasks to backlog
- [x] Search for tasks in backlog with Tags aswell
- [x] Daily tasks should be a different color node in calendar

## v0.22 — Polish & experience ✅
- [x] Dark mode
- [x] GitHub issue feedback integration
- [x] Animations & micro-interactions
- [x] Onboarding flow for new users
- [x] Push notifications / gentle nudge reminders
- [x] Offline support
- [x] Streak tracking for recurring tasks
- [x] Make it possible to log in with OAuth for both mobile and desktop
- [x] Costum profile picture thats get saved in the database, or pull the picture from the login service, if none of these still use defualt.
- [x] Inline auth error states (wrong password, account creation failures, duplicate email, etc.) instead of relying on native alert popups

## Design refresh (from "Nudge Redesign" artifact)
Token-level reskin (color, type, spacing, icons, elevation) plus a few new pieces of product surface. See the artifact for the full mockups: https://claude.ai/artifact/9e5w5oRWtM77gYTKKVJmQc
- [x] Warm-tinted design token pass (color/type/space/radius/elevation) matching `lib/theme.ts` — replaces the current cool-grey borders, Georgia/serif split, and hard-coded hexes
- [x] Replace Unicode glyph icons (tab bar, onboarding, calendar integration rows) with real SVG icon set — fixes the empty-box Apple Calendar icon
- [x] Dark-mode tag chip palette (today the light chip colors are just reused on dark surfaces)
- [x] Task detail sheet — tapping a task opens title/tag/repeat/due date/notes instead of only toggling complete
- [x] Swipe-to-delete with undo toast, replacing long-press + native confirm alert
- [x] Inline quick-add on the Today board, replacing the full-screen Add Task modal for the common case
- [x] Progress ring on the Today screen showing today's completion + streak
- [x] Move calendar integrations (Google/Apple) from the Calendar screen into Settings
- [x] "Gentle nudges" reminder toggle + nudge time in Settings
- [ ] "Export my data" option in Settings (tracked under v0.35)

## v0.23 — Power features ← we are here
- [x] Optional due dates on tasks (overdue indicator, sort by due date)
- [x] Swipe right on a Today task to move it back to the backlog (clears its due date, with undo)
- [x] Subtasks / checklists inside a task (flat checklist, progress shown on task card)
- [x] Smart daily suggestions (surface overdue + due-soon backlog items automatically)
- [x] Weekly overview screen (tasks completed, active tags, streak summary)
- [x] Focus mode (one task at a time, full screen, optional timer)

### Smarter suggestions (learned from your own history, on the device)
Every suggestion says why it's shown; nothing is sent anywhere and nothing moves without a tap.
- [x] Know your pace: how many tasks you usually finish on this weekday; Today shows it, and suggestions only fill the room left (overdue tasks always shown)
- [x] Your rhythms: tags you tend to do on certain weekdays ("You often do Errands on Saturdays") rank matching backlog tasks into the suggestions
- [x] Habits at risk: flag a habit you've been slipping on ("Missed 2 of the last 3 days"), and in the evening "1 habit left to keep your 5-day streak"
- [x] Backlog clean-up: tasks untouched for over a month get "Still want to do this?" with Add to today / Delete / Keep
- [x] Weekly insight: one plain sentence at the top of the weekly overview ("Your best day was Friday, and Health was your most consistent tag")

## v0.3 — Growth
- [x] In-app account deletion (required by the App Store and Play Store)
- [ ] iOS App Store submission
- [ ] Android Play Store submission
- [ ] Public web app
- [ ] Waitlist / landing page updates
- [ ] Public beta

### Launch readiness (from the Dec 2026 ideas review)
- [ ] Lean Canvas for Nudge (problem, who it's for, why they'd switch, how it earns) in `docs/lean-canvas.md`
- [x] Login and signup polish: readable width on desktop, autofill/password-manager hints, Enter submits
- [ ] Native rating prompt (`expo-store-review`) after a good moment, e.g. finishing the day or a 7-day streak. Never filter who gets asked by how happy they seem (against App Store rules); keep "Send feedback" as its own link in Settings
- [ ] Privacy-friendly analytics with opt-in consent in Settings (PostHog EU hosting, session replay off by default, inputs masked); update `store/privacy-answers.md` and the privacy policy to match
- [ ] Design pass on every screen with the Web Interface Guidelines + accessibility checks (contrast, labels, focus order, 44 px tap targets) on mobile and desktop
- [ ] Localized store listings: Swedish first, then 3–4 large markets; translate the app's own text for the same languages (i18n)
- [ ] Landing page: SEO basics (title, description, Open Graph, schema.org `SoftwareApplication`) and an `llms.txt`
- [ ] Launch-week submissions to ~30 free directories/communities (shortlist from awesome-submitlist)
- [ ] Short-form video plan: 3 Instagram trial reels a week from screen recordings

## v0.35 — Retention, done kindly
Ideas taken from how big habit apps keep people coming back, minus the guilt and dark patterns.
- [ ] Streak freeze: earn one by completing a full day, used automatically on a missed day, shown honestly
- [ ] Nudge variety: rotate reminder styles (habit at risk, streak, today's pace, backlog clean-up) instead of one repeated message; quiet hours; per-type on/off in Settings
- [ ] Smarter nudge timing: send the daily reminder near the time you usually open the app (computed on device)
- [ ] Copy review: no shaming language anywhere, every nudge easy to snooze or turn off
- [ ] "Export my data" in Settings (moved here from the design refresh list)

## v0.4 — Monetisation (only after launch data)
- [ ] Pick the model from real usage: e.g. Nudge Plus (themes, extra smart insights, health integrations) as a subscription or one-time unlock, with a clear free tier
- [ ] Paywall/onboarding research with real-app references (Mobbin) before building
- [ ] Clear prices in kronor/local currency, easy cancel, no fake countdowns or pre-ticked upsells (EU consumer rules)
- [ ] If a native macOS build ever exists: apply to Setapp

## v0.5 — Swedish context nudges
- [ ] "Leave now" nudges from live public-transport departures via Trafiklab open data (CC-BY 4.0): pick your stop and a task like "Gym 18:00", Nudge tells you when to leave
- [ ] Attribution to Trafiklab in Settings → About

## v0.6 — Health integrations
Connect Nudge to health data so recurring habits can auto-complete
based on real activity.

- [ ] Apple HealthKit integration (iOS)
  - Sleep, steps, calories, workouts
  - Auto-complete tasks when health goals are met
- [ ] Google Fit / Health Connect (Android)
  - Same as above for Android users
- [ ] App integrations via health aggregators
  - Sleep Cycle → via Apple Health
  - Lifesum → via Apple Health / Google Fit
  - Garmin, Fitbit, Oura → direct API or via health platforms
- [ ] Health dashboard in Settings
  - View synced health data
  - Map health metrics to recurring tasks

## v1.0 — Launch
- [ ] Full onboarding flow
- [ ] App store screenshots & marketing
- [ ] Launch video built with [Remotion](https://www.remotion.dev) (videos written in React, rendered to MP4)
  - Reuse real Nudge components through react-native-web so the video matches the app exactly
  - Animated text, task cards sliding in, feature callouts (daily board, streaks, gentle nudges)
  - Mix in short real screen recordings of the app for authenticity
  - Render 16:9 for the landing page/YouTube and 9:16 for socials/App Store preview from the same composition
- [ ] Public launch