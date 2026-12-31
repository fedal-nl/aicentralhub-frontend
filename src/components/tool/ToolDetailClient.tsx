'use client'

import {
  Box,
  Container,
  Grid,
  Typography,
  Divider,
  Stack,
  Chip,
  Button,
} from '@mui/material'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import CompareArrowsIcon from '@mui/icons-material/CompareArrows'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Tool } from '@/types/tool'
import { Review } from '@/types/review'
import ToolReviews from './ToolReviews'
import RelatedTools from './RelatedTools'
import Markdown from '@/components/common/Markdown'
import type { ToolTaxonomy, TaxonomyLink } from '@/lib/toolTaxonomy'
import { addUtmParams } from '@/lib/utm'
import { pricingChipSx, pricingLabel } from '@/lib/pricingColors'

interface Props {
  tool: Tool
  taxonomy: ToolTaxonomy
  reviews: Review[]
  averageRating: number
  relatedTools: Tool[]
}

// Callout linking to the subcategory's comparison/guide page. Only shown for
// subcategories whose editorial content sets `toolPageLink`.
function GuideCallout({
  toolName,
  subcategoryName,
  guide,
}: {
  toolName: string
  subcategoryName?: string
  guide: TaxonomyLink
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
        gap: 2.5,
        p: 3,
        borderRadius: '16px',
        background: 'rgba(14,116,144,0.06)',
        border: '1px solid rgba(14,116,144,0.25)',
      }}>
      <Box
        aria-hidden
        sx={{
          flexShrink: 0,
          width: 48,
          height: 48,
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          background: (theme) => theme.customColors.lightAccent,
        }}>
        <CompareArrowsIcon />
      </Box>
      <Box sx={{ flexGrow: 1 }}>
        <Typography
          variant="subtitle1"
          component="p"
          sx={{
            fontWeight: 700,
            color: (theme) => theme.customColors.lightText,
          }}>
          {guide.name}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: (theme) => theme.customColors.lightTextSecondary,
            mt: 0.25,
          }}>
          See how {toolName} compares with other{' '}
          {subcategoryName ?? 'similar'} tools.
        </Typography>
      </Box>
      <Button
        component={Link}
        href={guide.href}
        variant="outlined"
        endIcon={<ArrowForwardIcon />}
        sx={{
          flexShrink: 0,
          fontWeight: 700,
          borderRadius: '10px',
          color: (theme) => theme.customColors.lightAccent,
          borderColor: (theme) => theme.customColors.lightAccent,
          '&:hover': {
            borderColor: (theme) => theme.customColors.lightAccent,
            background: 'rgba(14,116,144,0.08)',
          },
        }}>
        Compare tools
      </Button>
    </Box>
  )
}

// Category/subcategory value in the Tool Details box: a link to its listing
// page when it could be resolved, plain text otherwise.
function TaxonomyValue({
  link,
  fallback,
}: {
  link?: TaxonomyLink
  fallback: string
}) {
  return (
    <Typography
      variant="body2"
      sx={{
        color: (theme) => theme.customColors.lightText,
        fontWeight: 600,
        mt: 0.5,
      }}>
      {link ? (
        <Link href={link.href} style={{ color: '#0E7490' }}>
          {link.name}
        </Link>
      ) : (
        fallback
      )}
    </Typography>
  )
}

export default function ToolDetailClient({
  tool,
  taxonomy,
  reviews,
  averageRating,
  relatedTools,
}: Props) {
  const router = useRouter()

  return (
    <Box
      sx={{
        background: (theme) => theme.customColors.lightBgAlt,
        minHeight: '100vh',
      }}>
      <Container maxWidth="xl" sx={{ py: 8 }}>
        <Grid container spacing={6}>
          {/* Main content */}
          <Grid size={{ xs: 12, md: 8 }}>
            <Stack spacing={6}>
              {tool.longDescription && (
                <Box>
                  <Typography
                    variant="h5"
                    component="h2"
                    sx={{
                      fontWeight: 800,
                      color: (theme) => theme.customColors.lightText,
                      mb: 3,
                    }}>
                    About {tool.name}
                  </Typography>
                  <Markdown
                    content={tool.longDescription}
                    allowLinks={false}
                  />
                </Box>
              )}

              {taxonomy.guide && (
                <GuideCallout
                  toolName={tool.name}
                  subcategoryName={taxonomy.subcategory?.name}
                  guide={taxonomy.guide}
                />
              )}

              <Divider
                sx={{
                  borderColor: (theme) => theme.customColors.lightBorderSubtle,
                }}
              />

              <ToolReviews
                toolId={tool.id}
                toolName={tool.name}
                reviews={reviews}
                averageRating={averageRating}
                reviewCount={reviews.length}
              />
            </Stack>
          </Grid>

          {/* Sidebar */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Box
              sx={{
                background: (theme) => theme.customColors.lightBg,
                border: (theme) =>
                  `1px solid ${theme.customColors.lightBorder}`,
                borderRadius: '16px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                p: 3,
                position: 'sticky',
                top: 90,
              }}>
              <Typography
                variant="h6"
                component="h2"
                sx={{
                  fontWeight: 700,
                  color: (theme) => theme.customColors.lightText,
                  mb: 3,
                }}>
                Tool Details
              </Typography>

              <Stack spacing={2.5}>
                <Box>
                  <Typography
                    variant="caption"
                    sx={{
                      color: (theme) => theme.customColors.lightTextSecondary,
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                    }}>
                    Category
                  </Typography>
                  <TaxonomyValue
                    link={taxonomy.category}
                    fallback={tool.category}
                  />
                </Box>

                <Box>
                  <Typography
                    variant="caption"
                    sx={{
                      color: (theme) => theme.customColors.lightTextSecondary,
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                    }}>
                    Subcategory
                  </Typography>
                  <TaxonomyValue
                    link={taxonomy.subcategory}
                    fallback={tool.subcategory}
                  />
                </Box>

                <Box>
                  <Typography
                    variant="caption"
                    sx={{
                      color: (theme) => theme.customColors.lightTextSecondary,
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                    }}>
                    Pricing
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <Chip
                      label={pricingLabel(tool.pricing)}
                      size="small"
                      sx={{
                        fontWeight: 600,
                        fontSize: '0.75rem',
                        ...pricingChipSx(tool.pricing),
                      }}
                    />
                  </Box>
                </Box>

                <Box>
                  <Typography
                    variant="caption"
                    sx={{
                      color: (theme) => theme.customColors.lightTextSecondary,
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                    }}>
                    App Type
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: (theme) => theme.customColors.lightText,
                      fontWeight: 600,
                      mt: 0.5,
                      textTransform: 'capitalize',
                    }}>
                    {tool.appType.replace('-', ' ')}
                  </Typography>
                </Box>

                <Box>
                  <Typography
                    variant="caption"
                    sx={{
                      color: (theme) => theme.customColors.lightTextSecondary,
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                    }}>
                    Website
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    <Link
                      href={addUtmParams(tool.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#0E7490' }}>
                      {tool.url.replace('https://', '')}
                    </Link>
                  </Typography>
                </Box>

                <Divider
                  sx={{
                    borderColor: (theme) =>
                      theme.customColors.lightBorderSubtle,
                  }}
                />

                <Button
                  component="a"
                  href={addUtmParams(tool.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="contained"
                  fullWidth
                  endIcon={<OpenInNewIcon />}
                  sx={{
                    fontWeight: 700,
                    borderRadius: '10px',
                    py: 1.5,
                    background: (theme) =>
                      `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                    color: '#fff',
                    '&:hover': {
                      background: (theme) =>
                        `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})`,
                    },
                  }}>
                  Visit {tool.name}
                </Button>

                <Typography
                  variant="caption"
                  sx={{
                    color: (theme) => theme.customColors.lightTextSecondary,
                    lineHeight: 1.6,
                    display: 'block',
                  }}>
                  Listed for information only. AI CentralHub isn&apos;t
                  affiliated with {tool.name} and doesn&apos;t endorse it. See
                  our{' '}
                  <Link href="/terms" style={{ color: '#0E7490' }}>
                    Terms of Use
                  </Link>{' '}
                  ·{' '}
                  {/* A button, not a link: each tool's prefilled contact URL
                      (?reason=…&tool=<slug>) is a separate page to crawlers,
                      and they fetched thousands of them despite nofollow. */}
                  <Box
                    component="button"
                    type="button"
                    onClick={() =>
                      router.push(
                        `/contact?reason=report-listing&tool=${encodeURIComponent(tool.slug)}`,
                      )
                    }
                    sx={{
                      p: 0,
                      border: 0,
                      background: 'none',
                      font: 'inherit',
                      color: '#0E7490',
                      cursor: 'pointer',
                      '&:hover': { textDecoration: 'underline' },
                    }}>
                    Report this listing
                  </Box>
                </Typography>
              </Stack>
            </Box>
          </Grid>
        </Grid>

        <Box sx={{ mt: 10 }}>
          <Divider
            sx={{
              borderColor: (theme) => theme.customColors.lightBorderSubtle,
              mb: 6,
            }}
          />
          <RelatedTools tools={relatedTools} currentSlug={tool.slug} />
        </Box>
      </Container>
    </Box>
  )
}
