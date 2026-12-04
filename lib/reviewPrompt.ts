import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as StoreReview from 'expo-store-review'

// Asks for an App Store / Play rating with the stores' own prompt, at a good
// moment only. Rules:
// - Everyone who qualifies is asked the same way. We never check whether
//   someone seems happy first and only send happy people to the store
//   ("review gating" breaks App Store guideline 5.6.1). Feedback lives in
//   Settings → Send feedback, separate from this.
// - Only after the app has been in use for a week, only once a full day of
//   at least MIN_TASKS tasks is done, and at most once every ASK_EVERY_DAYS.
// - The OS adds its own limits (iOS shows the prompt at most 3 times a year
//   and may show nothing), so the call can quietly do nothing.

const FIRST_SEEN_KEY = 'nudge.review.firstSeen'
const LAST_ASKED_KEY = 'nudge.review.lastAsked'
const DAY = 86_400_000
const MIN_DAYS_OF_USE = 7
const ASK_EVERY_DAYS = 120
const MIN_TASKS = 3
const DELAY_MS = 1200 // let the completion animation finish first

export const supportsReviewPrompt = Platform.OS === 'ios' || Platform.OS === 'android'

/** Remember when the app was first used on this device (no-op after the first call). */
export async function markFirstSeen(now = Date.now()) {
  if (!supportsReviewPrompt) return
  const existing = await AsyncStorage.getItem(FIRST_SEEN_KEY).catch(() => null)
  if (!existing) await AsyncStorage.setItem(FIRST_SEEN_KEY, String(now)).catch(() => {})
}

export function shouldAsk(opts: {
  now: number
  firstSeen: number | null
  lastAsked: number | null
  tasksDoneToday: number
}): boolean {
  const { now, firstSeen, lastAsked, tasksDoneToday } = opts
  if (tasksDoneToday < MIN_TASKS) return false
  if (firstSeen === null || now - firstSeen < MIN_DAYS_OF_USE * DAY) return false
  if (lastAsked !== null && now - lastAsked < ASK_EVERY_DAYS * DAY) return false
  return true
}

/** Call when the user has just finished every task on today's board. */
export async function maybeAskForReview(tasksDoneToday: number) {
  if (!supportsReviewPrompt) return
  try {
    const now = Date.now()
    const [first, last] = await Promise.all([
      AsyncStorage.getItem(FIRST_SEEN_KEY),
      AsyncStorage.getItem(LAST_ASKED_KEY),
    ])
    const ok = shouldAsk({
      now,
      firstSeen: first ? Number(first) : null,
      lastAsked: last ? Number(last) : null,
      tasksDoneToday,
    })
    if (!ok) return
    if (!(await StoreReview.isAvailableAsync()) || !(await StoreReview.hasAction())) return
    await AsyncStorage.setItem(LAST_ASKED_KEY, String(now))
    setTimeout(() => { StoreReview.requestReview().catch(() => {}) }, DELAY_MS)
  } catch {
    // A rating prompt is never worth an error.
  }
}
