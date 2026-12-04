import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import * as Crypto from 'expo-crypto'

// Opt-in, anonymous product analytics sent straight to PostHog's EU cloud.
// No SDK, no autocapture, no session replay, no person profiles: only the few
// named events below, with an anonymous random ID that is reset when the user
// turns sharing off. Never send task titles, notes, tags, emails or user IDs.
// Off by default; the Settings toggle only shows when a project key is set.

const API_KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY ?? ''
const HOST = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com'
const OPT_IN_KEY = 'nudge.analytics.optIn'
const ANON_ID_KEY = 'nudge.analytics.anonId'
const LAST_OPEN_KEY = 'nudge.analytics.lastOpenDay'

export const analyticsAvailable = API_KEY.length > 0

export type AnalyticsEvent =
  | { name: 'app_opened' }
  | { name: 'task_completed'; props: { habit: boolean } }
  | { name: 'day_completed'; props: { tasks: number } }

let optedIn: boolean | null = null
const listeners = new Set<(v: boolean) => void>()

async function loadOptIn(): Promise<boolean> {
  if (optedIn === null) {
    optedIn = (await AsyncStorage.getItem(OPT_IN_KEY).catch(() => null)) === 'true'
  }
  return optedIn
}

async function anonId(): Promise<string> {
  let id = await AsyncStorage.getItem(ANON_ID_KEY).catch(() => null)
  if (!id) {
    id = Crypto.randomUUID()
    await AsyncStorage.setItem(ANON_ID_KEY, id).catch(() => {})
  }
  return id
}

export async function setAnalyticsOptIn(value: boolean) {
  optedIn = value
  await AsyncStorage.setItem(OPT_IN_KEY, String(value)).catch(() => {})
  // Turning sharing off also forgets the anonymous ID, so a later opt-in starts fresh.
  if (!value) await AsyncStorage.removeItem(ANON_ID_KEY).catch(() => {})
  listeners.forEach(l => l(value))
}

/** Current opt-in state for the Settings toggle. */
export function useAnalyticsOptIn(): [boolean, (v: boolean) => Promise<void>] {
  const [value, setValue] = useState(optedIn ?? false)
  useEffect(() => {
    let alive = true
    loadOptIn().then(v => { if (alive) setValue(v) })
    listeners.add(setValue)
    return () => { alive = false; listeners.delete(setValue) }
  }, [])
  return [value, setAnalyticsOptIn]
}

/** Fire-and-forget. Does nothing unless the user opted in and a key is configured. */
export function track(event: AnalyticsEvent) {
  if (!analyticsAvailable) return
  void (async () => {
    try {
      if (!(await loadOptIn())) return
      await fetch(`${HOST}/capture/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: API_KEY,
          event: event.name,
          distinct_id: await anonId(),
          timestamp: new Date().toISOString(),
          properties: {
            ...('props' in event ? event.props : {}),
            platform: Platform.OS,
            app_version: Constants.expoConfig?.version ?? 'unknown',
            $process_person_profile: false,
            $geoip_disable: true,
          },
        }),
      })
    } catch {
      // Offline or blocked: analytics is optional, drop the event.
    }
  })()
}

/** `app_opened` at most once per calendar day per device. */
export async function trackDailyOpen() {
  if (!analyticsAvailable || !(await loadOptIn())) return
  const today = new Date().toDateString()
  const last = await AsyncStorage.getItem(LAST_OPEN_KEY).catch(() => null)
  if (last === today) return
  await AsyncStorage.setItem(LAST_OPEN_KEY, today).catch(() => {})
  track({ name: 'app_opened' })
}
