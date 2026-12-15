import { Tool } from '@/types/tool'

// Pricing values exactly as the backend stores them (AITool.pricing_model).
// The /ai-tools filter, the submit form and the pricing chips all use this
// list, so the site only offers values the backend can actually match.
export const PRICING_VALUES: Tool['pricing'][] = [
  'free',
  'freemium',
  'paid',
  'trial',
  'contact-for-pricing',
]

// Display names. The backend stores a free trial as "trial"; the site shows
// it as "Free Trial", like the Django admin label.
const PRICING_LABELS: Record<Tool['pricing'], string> = {
  free: 'Free',
  freemium: 'Freemium',
  paid: 'Paid',
  trial: 'Free Trial',
  'contact-for-pricing': 'Contact For Pricing',
}

// Links and bookmarks from before this fix use ?pricing=free-trial, which
// the backend doesn't store. Map it to "trial" so they still show results.
export const normalizePricing = (
  value?: string | null,
): string | undefined => {
  if (!value) return undefined
  return value === 'free-trial' ? 'trial' : value
}

export const pricingColor: Record<Tool['pricing'], string> = {
  free: '#00D4FF',
  freemium: '#7B2FFF',
  paid: '#FF6B6B',
  trial: '#00E5A0',
  'contact-for-pricing': '#FF9500',
}

// Text colours for pricing chips on light backgrounds — same hues, deeper,
// so they pass WCAG AA (≥ 4.5:1) on the chip's own tinted background. The
// base colours above are still used for the tint/border and the dark OG image.
export const pricingTextOnLight: Record<Tool['pricing'], string> = {
  free: '#0E7490',
  freemium: '#6D28D9',
  paid: '#B91C1C',
  trial: '#047857',
  'contact-for-pricing': '#92400E',
}

// Fallback for pricing values outside the known set (previously rendered as
// near-white text on a white card).
const FALLBACK_PRICING_COLOR = '#5B6678'

export const pricingChipSx = (pricing: Tool['pricing']) => {
  const hue = pricingColor[pricing] ?? FALLBACK_PRICING_COLOR
  return {
    background: `${hue}22`,
    color: pricingTextOnLight[pricing] ?? FALLBACK_PRICING_COLOR,
    border: `1px solid ${hue}44`,
  }
}

// A value the backend adds later falls back to title case.
export const pricingLabel = (pricing: string) =>
  PRICING_LABELS[pricing as Tool['pricing']] ??
  pricing
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
