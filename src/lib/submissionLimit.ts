import { authenticatedFetch, getCurrentUserProfile } from '@/lib/backendAuth'
import type { PaginatedResponse, ToolSubmission } from '@/types/tool'

// How many tools one account can submit in any 24-hour period.
export const MAX_SUBMISSIONS_PER_DAY = 3

const DAY_MS = 24 * 60 * 60 * 1000

// Safety stop, so an account with a very long history can't cause an endless
// series of backend requests.
const MAX_PAGES = 20

// Accounts that may no longer submit tools: a comma-separated list of email
// addresses in SUBMIT_BLOCKED_EMAILS. Kept in an environment variable because
// this repository is public.
export function isBlockedSubmitter(email: string): boolean {
  const blocked = (process.env.SUBMIT_BLOCKED_EMAILS ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
  return blocked.includes(email.trim().toLowerCase())
}

// True when the signed-in user already submitted the maximum number of tools
// in the past 24 hours. Every status counts, so a quick rejection doesn't free
// up a slot. All pages are read because the endpoint doesn't guarantee an
// order. If the check itself fails, the submission is allowed: a backend
// hiccup shouldn't block genuine submitters.
export async function hasReachedDailyLimit(): Promise<boolean> {
  try {
    const profile = await getCurrentUserProfile()
    if (!profile) return false

    const since = Date.now() - DAY_MS
    let recent = 0

    for (let page = 1; page <= MAX_PAGES; page++) {
      const res = await authenticatedFetch(
        `/api/profiles/${profile.id}/tools/?page=${page}`,
        { cache: 'no-store' },
      )
      if (!res.ok) {
        console.warn(`Submission limit check failed: status ${res.status}`)
        return false
      }

      const data: PaginatedResponse<ToolSubmission> = await res.json()
      recent += data.results.filter(
        (submission) => new Date(submission.submitted_at).getTime() > since,
      ).length

      if (recent >= MAX_SUBMISSIONS_PER_DAY) return true
      if (!data.next) return false
    }
    return false
  } catch (error) {
    console.warn('Submission limit check failed:', error)
    return false
  }
}
