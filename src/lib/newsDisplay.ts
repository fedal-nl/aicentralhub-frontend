// Shared by the news page and the homepage news column, so a source has the
// same color and dates look the same in both places.

// Darker brand shades so the source name passes 4.5:1 on white (WCAG AA).
// Originals: techcrunch #00a2ff, the-verge #FF6B35, mit #00B894, decoder #ca7b0e
export const SOURCE_COLORS: Record<string, string> = {
  techcrunch: '#0070B8',
  venturebeat: '#7B2FFF',
  'the-verge': '#C2410C',
  'mit-tech-review': '#047857',
  'the-decoder': '#A05A00',
  'ars-technica-ai': '#8a427d',
}

// Fixed timezone so the server (UTC) and the visitor's browser format the
// same date. Without it, articles published near midnight render a different
// day on each side, causing a hydration mismatch (React error #418).
export function formatNewsDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  } catch {
    return dateStr
  }
}
