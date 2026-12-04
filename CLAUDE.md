# Nudge

Calm daily task and habit planner. React Native + Expo SDK 55 (iOS, Android, web), TypeScript, Expo Router, Supabase (Postgres + RLS + edge functions), TanStack Query v5, NativeWind. See README.md for setup and Roadmap.md for what's next.

## Where things live
- `app/` screens (file-based routes: `(auth)`, `(onboarding)`, `(tabs)`, `focus.tsx`)
- `components/` UI, `hooks/` data and device logic, `lib/` Supabase client, theme tokens (`lib/theme.ts`), helpers
- `supabase/migrations/` numbered SQL migrations, `supabase/functions/` Deno edge functions
- `store/` App Store / Play listing copy, privacy answers and privacy policy

## Conventions
- Colours, spacing, radius and fonts come from `lib/theme.ts` via `useTheme()`; no hard-coded hex values. Every screen must work in light and dark mode.
- Smart suggestions are computed on the device and each one says why it is shown. Keep it that way: no user data leaves the device for suggestions.
- New tables need RLS policies in a new numbered migration; never edit an existing migration.
- Tone in UI copy: calm and guilt-free (no "You failed your streak!"-style messages).
- Inputs: set `autoComplete`/`textContentType`, an `accessibilityLabel`, and `onSubmitEditing` on the last field of a form.

## Checks
- `npm run typecheck` must pass (CI runs it on every push).
- For UI changes, look at the result: `npx expo export --platform web` and open it (e.g. with Playwright CLI) at mobile (390 px) and desktop widths.
