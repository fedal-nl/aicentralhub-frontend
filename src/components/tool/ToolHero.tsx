'use client'

import Link from 'next/link'
import {
  SxProps,
  Theme,
  Box,
  Container,
  Typography,
  Chip,
  Button,
  Stack,
  Rating,
} from '@mui/material'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import FavoriteButton from './FavoriteButton'
import SubmittedByBadge from './SubmittedByBadge'
import { Tool } from '@/types/tool'
import type { ToolTaxonomy } from '@/lib/toolTaxonomy'
import ToolLogo from './ToolLogo'
import { addUtmParams } from '@/lib/utm'
import { pricingChipSx, pricingLabel } from '@/lib/pricingColors'

interface ToolHeroProps {
  tool: Tool
  taxonomy: ToolTaxonomy
}

const breadcrumbLinkSx: SxProps<Theme> = {
  color: (theme: Theme) => theme.customColors.lightTextSecondary,
  '&:hover': { color: 'primary.main' },
}

const separatorSx: SxProps<Theme> = {
  color: (theme: Theme) => theme.customColors.lightTextSecondary,
}

const chipSx: SxProps<Theme> = {
  fontSize: '0.75rem',
  background: (theme: Theme) => theme.customColors.lightChipBg,
  border: (theme: Theme) => `1px solid ${theme.customColors.lightBorder}`,
  color: (theme: Theme) => theme.customColors.lightTextSecondary,
}

export default function ToolHero({ tool, taxonomy }: ToolHeroProps) {
  const { category, subcategory } = taxonomy

  // Boolean on purpose: `{tool.rating && (...)}` rendered a literal "0" next
  // to the Visit button when the backend rating is 0 (React prints numbers).
  const hasRating = !!tool.rating && (tool.reviewCount ?? 0) > 0

  return (
    <Box
      sx={{
        background: (theme) => theme.customColors.lightBg,
        borderBottom: (theme) =>
          `1px solid ${theme.customColors.lightBorderSubtle}`,
        py: 6,
      }}>
      <Container maxWidth="xl">
        {/* Breadcrumb */}
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', mb: 4, flexWrap: 'wrap' }}>
          <Button
            component={Link}
            href="/ai-tools"
            startIcon={<ArrowBackIcon fontSize="small" />}
            size="small"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              '&:hover': { color: 'primary.main' },
            }}>
            AI Tools
          </Button>
          {/* Real links to the category and subcategory listing pages:
              AI Tools › Audio › Music › Tool */}
          {category && (
            <>
              <Typography variant="body2" sx={separatorSx}>
                ›
              </Typography>
              <Button
                component={Link}
                href={category.href}
                size="small"
                sx={breadcrumbLinkSx}>
                {category.name}
              </Button>
            </>
          )}
          {subcategory && subcategory.name !== category?.name && (
            <>
              <Typography variant="body2" sx={separatorSx}>
                ›
              </Typography>
              <Button
                component={Link}
                href={subcategory.href}
                size="small"
                sx={breadcrumbLinkSx}>
                {subcategory.name}
              </Button>
            </>
          )}
          <Typography variant="body2" sx={separatorSx}>
            ›
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: (theme) => theme.customColors.lightAccent }}>
            {tool.name}
          </Typography>
        </Stack>

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          sx={{
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', md: 'center' },
            gap: 4,
          }}>
          <Box sx={{ flex: 1 }}>
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
              {category ? (
                <Chip
                  label={category.name}
                  size="small"
                  component={Link}
                  href={category.href}
                  clickable
                  sx={chipSx}
                />
              ) : (
                <Chip label={tool.category} size="small" sx={chipSx} />
              )}
              {subcategory ? (
                <Chip
                  label={subcategory.name}
                  size="small"
                  component={Link}
                  href={subcategory.href}
                  clickable
                  sx={chipSx}
                />
              ) : (
                <Chip label={tool.subcategory} size="small" sx={chipSx} />
              )}
              <Chip
                label={pricingLabel(tool.pricing)}
                size="small"
                sx={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  ...pricingChipSx(tool.pricing),
                }}
              />
              <SubmittedByBadge isOwner={tool.isCreatedByCurrentUser} />
            </Stack>

            <Typography
              variant="h2"
              component="h1"
              sx={{
                fontWeight: 800,
                color: (theme) => theme.customColors.lightText,
                mb: 1.5,
              }}>
              {tool.name}
            </Typography>

            <Typography
              variant="body1"
              sx={{
                color: (theme) => theme.customColors.lightTextSecondary,
                lineHeight: 1.8,
                maxWidth: 600,
                mb: 3,
              }}>
              {tool.description}
            </Typography>

            {hasRating && tool.rating && (
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ alignItems: 'center', mb: 3 }}>
                <Rating
                  value={tool.rating}
                  precision={0.5}
                  readOnly
                  sx={{ color: 'primary.main' }}
                />
                <Typography
                  variant="body1"
                  sx={{
                    fontWeight: 700,
                    color: (theme) => theme.customColors.lightText,
                  }}>
                  {tool.rating.toFixed(1)}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: (theme) => theme.customColors.lightTextSecondary,
                  }}>
                  ({tool.reviewCount}{' '}
                  {tool.reviewCount === 1 ? 'review' : 'reviews'})
                </Typography>
              </Stack>
            )}

            <Button
              component="a"
              href={addUtmParams(tool.url)}
              target="_blank"
              rel="noopener noreferrer"
              variant="contained"
              size="large"
              endIcon={<OpenInNewIcon />}
              sx={{
                fontWeight: 700,
                borderRadius: '12px',
                px: 4,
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
            <FavoriteButton toolId={tool.id} size="large" />
          </Box>

          <ToolLogo
            logo={tool.logo}
            name={tool.name}
            size={160}
            borderRadius={24}
          />
        </Stack>
      </Container>
    </Box>
  )
}
