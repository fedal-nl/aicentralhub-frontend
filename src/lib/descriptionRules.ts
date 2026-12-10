// Shared rules for tool descriptions, used by the submit form (client) and
// the /api/submit-tool route (server), so both always agree.
//
// Minimums are checked on the *visible* text: Markdown symbols and extra
// whitespace don't count, so a description can't be padded to the minimum
// with '******' or blank lines. Maximums are checked on the raw text, which
// is what gets stored.

export const SHORT_DESC_MIN = 80
// Matches the length Google shows for a meta description; the short
// description doubles as the meta description fallback.
export const SHORT_DESC_MAX = 160
// Roughly 80 words: enough for what the tool does, who it's for and pricing.
export const LONG_DESC_MIN = 500
export const LONG_DESC_MAX = 2000

// Plain text a reader would see once Markdown is rendered.
export function visibleText(markdown: string): string {
  return markdown
    .replace(/\r\n?/g, '\n')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // [text](url) -> text
    .replace(/^\s{0,3}#{1,6}\s+/gm, '') // heading markers
    .replace(/^\s*([-*+]|\d+[.)])\s+/gm, '') // list markers
    .replace(/[*_`~#>]+/g, '') // emphasis, code, quote markers
    .replace(/\s+/g, ' ')
    .trim()
}

// The short description is plain text (it's used in meta tags, cards and
// structured data), so any Markdown a submitter adds is removed.
export function toPlainShortDescription(text: string): string {
  return visibleText(text)
}

export function visibleLength(markdown: string): number {
  return visibleText(markdown).length
}

// Returns a user-facing error message, or null when both are valid.
export function validateDescriptions(
  shortDescription: string,
  longDescription: string,
): string | null {
  const shortText = toPlainShortDescription(shortDescription)
  const longText = visibleText(longDescription)

  if (shortText.length < SHORT_DESC_MIN) {
    return `The short description needs at least ${SHORT_DESC_MIN} characters.`
  }
  if (shortText.length > SHORT_DESC_MAX) {
    return `The short description can be at most ${SHORT_DESC_MAX} characters.`
  }
  if (longText.length < LONG_DESC_MIN) {
    return `The full description needs at least ${LONG_DESC_MIN} characters of text.`
  }
  if (longDescription.trim().length > LONG_DESC_MAX) {
    return `The full description can be at most ${LONG_DESC_MAX} characters.`
  }
  // No separate "long repeats short" check: the minimums (500 vs max 160)
  // already make an identical copy impossible.
  return null
}
