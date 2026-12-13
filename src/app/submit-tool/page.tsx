import { Metadata } from 'next'
import { auth } from '@/auth'
import SubmitToolPageClient from '@/components/submit-tool/SubmitToolPageClient'
import SubmitToolLanding from '@/components/submit-tool/SubmitToolLanding'

export const metadata: Metadata = {
  title: 'Submit Your AI Tool for Free',
  description:
    'List your AI tool on AI CentralHub for free. Sign in, submit your tool, and our team reviews it within 3-5 business days.',
  alternates: { canonical: '/submit-tool' },
}

// Depends on the visitor's session, so it must never be cached. Same reason
// as /login: Hostinger's cache served stale RSC payloads for auth-dependent
// routes before these were set.
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

// Public page. Logged-out visitors (and search engines) get the landing page
// with the listing rules; signed-in users get the submission form. The
// submit API route checks the session itself, so the form is still protected.
export default async function SubmitToolPage() {
  const session = await auth()
  return session?.user ? <SubmitToolPageClient /> : <SubmitToolLanding />
}
