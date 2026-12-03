# AI CentralHub — Frontend

The official frontend for [ai-centralhub.com](https://ai-centralhub.com), a free AI tools directory covering thousands of tools across 12 categories and 50+ subcategories.

## Tech Stack

| | |
|---|---|
| **Framework** | Next.js 15 (App Router) |
| **Language** | TypeScript |
| **UI Library** | MUI v9 (all styling via `sx`) |
| **Font** | Space Grotesk (next/font/google) |
| **Auth** | NextAuth.js v5 (Google + GitHub OAuth) |
| **Email** | Resend |
| **Analytics** | Google Analytics GA4 (loaded in consent-denied mode until the visitor accepts the cookie banner) |
| **Hosting** | Hostinger (Node.js hosting) |
| **DNS / CDN / Security** | Cloudflare |
| **Backend** | Django REST API (separate repo) |

## Getting Started

### Prerequisites
- Node.js 22+
- npm

### Installation

```bash
git clone https://github.com/fedal-nl/aicentralhub-frontend.git
cd aicentralhub-frontend
npm install
```

### Environment Variables

Copy `.env.example` to `.env.local` in the root and fill in the values:

```env
# Backend
BACKEND_URL=http://localhost:8000
API_KEY=your_api_key_here
DJANGO_ADMIN_URL=

# Auth
AUTH_SECRET=generate_with_openssl_rand_-base64_32
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

# Email
RESEND_API_KEY=
CONTACT_EMAIL=your_inbox@example.com

# Analytics
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX

# App
NEXT_PUBLIC_BASE_URL=http://localhost:3000
FALLBACK_TOOL_COUNT=5000
```

See [Environment Variables (Production)](#environment-variables-production) for what each one does.

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Use `npm run dev` for testing login locally.

### Production Build

```bash
npm run build
npm run start
```

The build uses Next.js `output: 'standalone'`. To test login against a local `npm run start`, set `AUTH_TRUST_HOST=true` in `.env.local`.

### Lint and type check

```bash
npm run lint
npx tsc --noEmit
```

Run both, plus `npm run build`, before opening a PR. CI runs the same steps.

### Docker

A multi-stage `Dockerfile` (Node 22 Alpine, non-root user, port 3000) builds and runs the standalone server. `Dockerfile.dev` is provided for development.

```bash
docker build -t aicentralhub-frontend .
docker run -p 3000:3000 --env-file .env.local aicentralhub-frontend
```

`NEXT_PUBLIC_*` variables are inlined at build time, so they must be available when the image is built.

## Deployment

Production runs on Hostinger Node.js hosting, with DNS and the security/CDN layer provided by Cloudflare. Production environment variables (see below) are set in the Hostinger panel.

Merging a pull request into `main` triggers a Hostinger deployment automatically. Anything merged goes live, so make sure lint and build pass before merging.

## Project Structure

```
src/
├── app/
│   ├── api/                    # Next.js API route handlers (proxies to backend)
│   │   ├── auth/               # NextAuth.js handler
│   │   ├── categories/         # Categories proxy (CDN-cacheable)
│   │   ├── contact/            # Contact form (Resend)
│   │   ├── favorites/          # Favorites proxy + [id] (authenticated)
│   │   ├── news-feed/          # News feed route
│   │   ├── newsletter/         # Newsletter subscription
│   │   ├── reviews/            # Reviews proxy + [id] (authenticated, revalidates tool page)
│   │   ├── submissions/        # Signed-in user's own tool submissions (dashboard)
│   │   ├── submit-tool/        # Tool submission (backend + Resend)
│   │   └── tools-proxy/        # Tools proxy (CDN-cacheable)
│   ├── about/                  # About us page
│   ├── ai-tools/               # AI tools listing + category + subcategory pages
│   ├── categories/             # Categories overview
│   ├── contact/                # Contact page
│   ├── dashboard/              # User dashboard (profile, favorites, submissions)
│   ├── featured-tools/         # Featured tools page
│   ├── login/ + signup/        # Auth pages
│   ├── news/                   # News page (scraped RSS feeds)
│   ├── submit-tool/            # Submit a tool page
│   ├── tool/[slug]/            # Tool detail pages
│   ├── privacy-policy/         # Privacy policy
│   ├── cookies-policy/         # Cookies policy
│   ├── opengraph-image.tsx     # Site-wide OG image (+ per-category and per-tool OG routes)
│   └── sitemap.ts              # Sitemap built from backend data
├── auth.ts                     # NextAuth.js configuration
├── middleware.ts               # Route protection (dashboard, submit-tool)
├── components/
│   ├── Navbar.tsx / Footer.tsx # Site chrome
│   ├── NotFoundClient.tsx      # 404 page
│   ├── about/                  # About page components
│   ├── ai-tools/               # AI tools page components + filters
│   ├── analytics/              # Google Analytics
│   ├── auth/                   # Login, signup, auth page layout, session handler
│   ├── categories/             # Categories page components
│   ├── contact/                # Contact page components
│   ├── dashboard/              # Dashboard, profile card, favorites list
│   ├── featured-tools/         # Featured tools page
│   ├── home/                   # Homepage sections
│   ├── legal/                  # Cookie consent + policy components
│   ├── news/                   # News page components
│   ├── skeletons/              # Loading skeleton components
│   ├── structured-data/        # JSON-LD structured data components
│   ├── submit-tool/            # Submit tool form
│   └── tool/                   # Tool card, list row, logo, detail, reviews, favorites button
├── data/
│   ├── legalContent.ts         # Privacy + cookies policy text
│   └── mockData.ts             # Empty shell (all data served from backend)
├── lib/
│   ├── api.ts                  # Backend API client (getTools, getCategories, getToolBySlug etc.)
│   ├── authEmails.ts           # Signup emails (Resend)
│   ├── backendAuth.ts          # Authenticated fetch helper
│   ├── categoryIcons.ts        # Category emoji icon mapping
│   ├── formatDate.ts           # Relative dates ("Added 3 days ago")
│   ├── parseRss.ts             # RSS parsing for the news feed
│   ├── pricingColors.ts        # Pricing color + label helpers
│   ├── toolCount.ts            # Dynamic tool count helper
│   └── utm.ts                  # UTM parameters on outbound tool/news links
├── theme/
│   ├── theme.ts                # MUI theme + customColors tokens
│   └── ThemeRegistry.tsx       # MUI + SessionProvider + FavoritesProvider wrapper
└── types/
    ├── auth.ts                 # Backend auth response types
    ├── favorite.ts             # Favorite interface
    ├── news.ts                 # News article types
    ├── next-auth.d.ts          # NextAuth session/JWT type augmentation
    ├── review.ts               # Review interface
    └── tool.ts                 # Tool, Category, Subcategory interfaces
```

## Key Architectural Decisions

- **Server vs Client Components** — Pages are Server Components that fetch their data and pass it as props to `*Client.tsx` Client Components for the interactive UI. Content that should be indexed (tool lists, categories, articles) is fetched on the server, not in `useEffect`, so it is in the initial HTML.
- **API proxying** — All backend calls go through Next.js API routes (`/api/*`) or server-side `lib/api.ts`, keeping the `API_KEY` server-side only, never exposed to the browser.
- **Auth flow** — NextAuth.js handles Google/GitHub OAuth. On first sign-in, the `jwt` callback POSTs to Django's `/api/auth/social/` to create a `UserProfile` and receive a backend JWT. That token is stored in the NextAuth session for authenticated API calls. Automatic token refresh is handled in the `jwt` callback using `/api/auth/token/refresh/`.
- **Theme tokens** — Custom colors defined in `theme.ts` via `customColors` for single-source-of-truth light-mode styling.
- **Dynamic tool count** — `src/lib/toolCount.ts` fetches the real count from the backend, rounds down to the nearest 100, and appends `+`. Revalidates hourly. `FALLBACK_TOOL_COUNT` is used only if the fetch fails.
- **Cookie consent** — The banner (`components/legal/CookieConsent.tsx`) stores the visitor's choice in `localStorage` under `cookie_consent`. Google Analytics starts with analytics storage denied and is only granted when the choice is `accepted`.
- **Legal content** — Privacy and cookies policy text lives in `src/data/legalContent.ts`. Update it, including the last-updated date, whenever hosting, analytics, email or any other data processor changes.
- **Path alias** — `@/*` maps to `src/*`.

## Rendering and Caching

Most traffic is crawlers, so pages are cached (ISR) wherever possible rather than rendered on every request.

| Route | Rendering | Revalidate |
|---|---|---|
| `/` (homepage) | Static + ISR, featured/recent/categories fetched server-side | 1 h |
| `/featured-tools` | Static + ISR, tools fetched server-side | 1 h |
| `/ai-tools/[category]`, `/ai-tools/[category]/[subcategory]` | `generateStaticParams` + ISR | 5 min |
| `/tool/[slug]` | ISR (`generateStaticParams` returns `[]`, pages cached on first visit) | 1 h, plus on-demand after a review is posted or deleted |
| `/news` | Static + ISR | 1 h |
| `/ai-tools` | Dynamic (filters/search params) | — |
| `/login` | Dynamic (`force-dynamic`, avoids Hostinger page-cache issues) | — |
| `sitemap.xml`, OG images | ISR | 24 h (site OG image 1 h) |

Rules worth knowing before changing a page:

- **Don't add `export const dynamic = 'force-dynamic'` or `cache: 'no-store'`** to public pages. Either one turns off caching for the whole route.
- **Dynamic-segment routes need `generateStaticParams`** (even one returning `[]`) for `revalidate` to take effect.
- **Tool slugs are validated** against the backend's slug list (`getValidSlugs()` in `lib/api.ts`) before a page is cached, so crawlers guessing URLs don't fill the ISR cache. The check fails open (renders rather than 404s) if the slug list can't be fetched.
- **`htmlLimitedBots: /.*/`** in `next.config.ts` disables streaming metadata, so `<title>`, description and canonical are always in the initial `<head>` (for Lighthouse and non-JS crawlers).
- **API proxies set `Cache-Control`** (`s-maxage` + `stale-while-revalidate`) so Cloudflare can cache them.
- **The navbar logo** is a pre-sized WebP (`public/assets/ai-centralhub-logo-dark-660.webp`) served with `unoptimized`, so it's a static, CDN-cached file rather than a `/_next/image` resize. The original PNG is kept for OG images and emails.

## Accessibility Conventions

Pages are kept at Lighthouse Accessibility 100. When adding UI:

- **One `<h1>` per page, headings in order.** MUI `variant` sets the look; use `component` to set the real tag (e.g. `variant="h3" component="h1"`). `ToolCard` and `ToolListRow` take a `headingComponent` prop (`h2` by default, `h3` under a section `<h2>`).
- **Accent color on light backgrounds** must be `customColors.lightAccent` (`#0E7490`), not `primary.main`. The cyan `#00D4FF` is only readable on dark backgrounds (1.7:1 on white).
- **Icon-only buttons and inputs need an `aria-label`.**
- **Repeated links** ("Details", "Visit") need a unique `aria-label` that includes the tool name.
- **Decorative images** use `alt=""`. Don't repeat visible text in `alt`.
- **Dates rendered on the server** must use a fixed `timeZone` (e.g. `'UTC'`) to avoid hydration mismatches between server and browser.

## News Page

`/news` shows articles from RSS feeds that the backend scrapes into "scraped pages". For each source, the page looks back up to 7 days (`MAX_LOOKBACK_DAYS`) for the most recent snapshot, and shows articles from the last 7 days. If the backend scraper stops running, the page empties once its last snapshot is older than 7 days.

## Dependencies and Security

`package.json` uses npm `overrides` to pin patched versions of transitive dependencies flagged by Hostinger's vulnerability scan (e.g. `postcss`, `cross-spawn`, `flatted`, and `minimatch` under `@typescript-eslint/typescript-estree`). Keep the minimatch override scoped: ESLint and its plugins still need minimatch 3.x.

**Don't run `npm audit fix`.** It downgrades typescript-eslint to a version that crashes on ESLint 9. Add or update an override instead, then check with `npm ls <package>`, `npm run lint` and `npm run build`.

## Branch Strategy

- `main` — production branch; merging deploys to Hostinger. Protected: changes go in through a pull request, and pushes are rejected until both required status checks pass.
- Work branches, merged via PR: `feat/*` (features), `fix/*` (bug and accessibility fixes), `perf/*` (performance), `chore/*` (dependencies, tooling).
- CI runs on every PR and push to `main`:
  - `.github/workflows/ci.yml` — TypeScript check → ESLint → build
  - `.github/workflows/docker.yml` — builds the Docker image (and pushes it to GHCR on `main`)

## Environment Variables (Production)

| Variable | Description |
|---|---|
| `BACKEND_URL` | Django REST API base URL |
| `API_KEY` | Server-side API key for backend (never `NEXT_PUBLIC_`) |
| `DJANGO_ADMIN_URL` | Django admin base URL, used for links in tool submission notification emails |
| `AUTH_SECRET` | NextAuth secret (generate with `openssl rand -base64 32`) |
| `AUTH_URL` | Production URL used by NextAuth (e.g. `https://ai-centralhub.com`) |
| `AUTH_TRUST_HOST` | Set to `true` when NextAuth runs without `AUTH_URL` behind a proxy (also needed for local `npm run start`) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret |
| `RESEND_API_KEY` | Resend API key for transactional email |
| `CONTACT_EMAIL` | Inbox that receives contact form submissions |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics GA4 measurement ID |
| `NEXT_PUBLIC_BASE_URL` | Production URL (e.g. https://ai-centralhub.com) |
| `FALLBACK_TOOL_COUNT` | Tool count shown if the live count fetch fails |

## License

MIT
