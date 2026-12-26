import { Metadata } from 'next'
import PolicyPageClient from '@/components/legal/PolicyPageClient'
import { termsOfUseContent } from '@/data/legalContent'

export const metadata: Metadata = {
  title: 'Terms of Use',
  description:
    'Terms of Use for AI CentralHub — how the directory works, how listings are reviewed, edited and removed, and the rules for submissions and reviews.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return <PolicyPageClient content={termsOfUseContent} />
}
