# Nudge

Calm daily task and habit planner. React Native + Expo SDK 55 (iOS, Android, web), TypeScript, Expo Router, Supabase (Postgres + RLS + edge functions), TanStack Query v5, NativeWind. See README.md for setup and Roadmap.md for what's next.

## Where things live
- `app/` screens (file-based routes: `(auth)`, `(onboarding)`, `(tabs)`, `focus.tsx`)
- `components/` UI, `hooks/` data and device logic, `lib/` Supabase client, theme tokens (`lib/theme.ts`), helpers
- `supabase/migrations/` numbered SQL migrations, `supabase/functions/` Deno edge functions
- `store/` App Store / Play listing copy, privacy answers and privacy policy

## Data layer (offline-first)
- All Supabase reads and writes go through TanStack Query hooks in `hooks/` (e.g. `useTasks`); screens don't call `supabase` directly for task data.
- The query cache is persisted to AsyncStorage (`lib/queryClient.ts`), so the app works offline. Never persist secrets: add such query keys to `SENSITIVE_QUERY_KEYS`.
- Any write a user can make while offline must use `resumableMutation(key, fn)` from `lib/resumableMutation.ts` (so it survives a restart) and, if it touches a task row, the shared task scope there so writes run in order.
- Show in-flight/queued writes from the mutation cache (`usePendingEdits`, `usePendingTicks`) so a background refetch can't revert the UI before the write lands.

## Config
- Env vars (all `EXPO_PUBLIC_*`, in `.env`, never committed): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `GOOGLE_CLIENT_ID`, optional `APPLE_SIGN_IN`, dev-only `DEV_LOGIN_EMAIL`/`DEV_LOGIN_PASSWORD`. Anything `EXPO_PUBLIC_` ends up in the app bundle, so never put a private key there; server secrets belong in Supabase edge function secrets.
- Every pushed branch is published as an EAS Update with the same name (`.github/workflows/eas-update.yml`), so it can be tested on a phone without a new build unless native dependencies change.

## Conventions
- Colours, spacing, radius and fonts come from `lib/theme.ts` via `useTheme()`; no hard-coded hex values. Every screen must work in light and dark mode.
- Smart suggestions are computed on the device and each one says why it is shown. Keep it that way: no user data leaves the device for suggestions.
- New tables need RLS policies in a new numbered migration; never edit an existing migration.
- Tone in UI copy: calm and guilt-free (no "You failed your streak!"-style messages).
- Inputs: set `autoComplete`/`textContentType`, an `accessibilityLabel`, and `onSubmitEditing` on the last field of a form.

## Checks
- `npm run typecheck` must pass (CI runs it on every push).
- For UI changes, look at the result: `npx expo export --platform web` and open it (e.g. with Playwright CLI) at mobile (390 px) and desktop widths.
