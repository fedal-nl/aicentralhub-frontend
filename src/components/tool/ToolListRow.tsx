'use client'

import Link from 'next/link'
import { Box, Typography, Chip, Button, Stack } from '@mui/material'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import FiberNewIcon from '@mui/icons-material/FiberNew'
import { Tool } from '@/types/tool'
import { pricingChipSx, pricingLabel } from '@/lib/pricingColors'
import { formatRelativeDate } from '@/lib/formatDate'
import FavoriteButton from './FavoriteButton'
import { addUtmParams } from '@/lib/utm'
import ToolLogo from './ToolLogo'

interface ToolListRowProps {
  tool: Tool
  index?: number
  isNew?: boolean
  secondaryLabel?: string
  // h2 on listing pages; h3 where the row sits under a section <h2>
  headingComponent?: 'h2' | 'h3'
}

export default function ToolListRow({
  tool,
  index,
  isNew = false,
  secondaryLabel,
  headingComponent = 'h2',
}: ToolListRowProps) {
  const dateLabel = isNew ? formatRelativeDate(tool.approvalDate) : null

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      sx={{
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        p: 3,
        gap: 2,
        transition: 'background 0.2s',
        '&:hover': { background: (theme) => `${theme.palette.primary.main}08` },
      }}>
      <Stack direction="row" spacing={3} sx={{ alignItems: 'center', flex: 1 }}>
        {index !== undefined && (
          <Typography
            variant="h6"
            component="span"
            aria-hidden="true"
            data-rank={String(index + 1).padStart(2, '0')}
            sx={{
              fontWeight: 800,
              color: (theme) => theme.customColors.lightBorder,
              minWidth: 32,
              fontSize: '1.2rem',
              '&::before': { content: 'attr(data-rank)' },
            }}
          />
        )}
        <ToolLogo logo={tool.logo} name={tool.name} size={44} />
        <Box sx={{ flex: 1 }}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: 'center', mb: 0.5, flexWrap: 'wrap' }}>
            <Typography
              variant="subtitle1"
              component={headingComponent}
              sx={{
                fontWeight: 700,
                color: (theme) => theme.customColors.lightText,
              }}>
              {tool.name}
            </Typography>
            {isNew && (
              <FiberNewIcon sx={{ fontSize: 20, color: 'primary.main' }} />
            )}
            <Chip
              label={secondaryLabel ?? tool.category}
              size="small"
              sx={{
                fontSize: '0.7rem',
                background: (theme) => theme.customColors.lightChipBg,
                border: (theme) =>
                  `1px solid ${theme.customColors.lightBorder}`,
                color: (theme) => theme.customColors.lightTextSecondary,
              }}
            />
            <Chip
              label={pricingLabel(tool.pricing)}
              size="small"
              sx={{
                fontSize: '0.7rem',
                fontWeight: 600,
                ...pricingChipSx(tool.pricing),
              }}
            />
            {dateLabel && (
              <Typography
                variant="caption"
                sx={{
                  color: (theme) => theme.customColors.lightTextSecondary,
                  fontWeight: 500,
                }}>
                {dateLabel}
              </Typography>
            )}
          </Stack>
          <Typography
            variant="body2"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              lineHeight: 1.6,
            }}>
            {tool.description}
          </Typography>
        </Box>
      </Stack>

      <Stack
        direction="row"
        spacing={1}
        sx={{
          flexShrink: 0,
          alignItems: 'center',
          width: { xs: '100%', sm: 'auto' },
        }}>
        <FavoriteButton toolId={tool.id} size="small" />
        <Button
          component={Link}
          href={`/tool/${tool.slug}`}
          aria-label={`${tool.name} details`}
          variant="outlined"
          size="small"
          fullWidth
          endIcon={<ArrowForwardIcon fontSize="small" />}
          sx={{
            borderColor: (theme) => theme.customColors.lightBorder,
            color: (theme) => theme.customColors.lightTextSecondary,
            borderRadius: '8px',
            '&:hover': {
              borderColor: 'primary.main',
              color: 'primary.main',
              background: (theme) => `${theme.palette.primary.main}11`,
            },
          }}>
          Details
        </Button>
        <Button
          component="a"
          href={addUtmParams(tool.url)}
          aria-label={`Visit ${tool.name} (opens in a new tab)`}
          target="_blank"
          rel="noopener noreferrer"
          variant="contained"
          size="small"
          fullWidth
          endIcon={<OpenInNewIcon fontSize="small" />}
          sx={{
            borderRadius: '8px',
            color: '#fff',
            background: (theme) =>
              `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
            '&:hover': {
              background: (theme) =>
                `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})`,
            },
          }}>
          Visit
        </Button>
      </Stack>
    </Stack>
  )
}
