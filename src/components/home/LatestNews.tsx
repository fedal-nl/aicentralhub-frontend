'use client'

import Link from 'next/link'
import { Box, Button, Divider, Stack, Typography } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { NewsHeadline } from '@/types/news'
import { SOURCE_COLORS, formatNewsDate } from '@/lib/newsDisplay'
import { addUtmParams } from '@/lib/utm'

interface LatestNewsProps {
  headlines: NewsHeadline[]
}

export default function LatestNews({ headlines }: LatestNewsProps) {
  return (
    <Box>
      <Box sx={{ mb: 5 }}>
        <Typography
          variant="overline"
          sx={{
            color: (theme) => theme.customColors.lightAccent,
            fontWeight: 700,
            letterSpacing: '0.15em',
          }}>
          Stay informed
        </Typography>
        <Typography
          variant="h4"
          component="h2"
          sx={{
            fontWeight: 800,
            color: (theme) => theme.customColors.lightText,
            mt: 0.5,
          }}>
          Latest AI News
        </Typography>
      </Box>

      <Box
        sx={{
          background: (theme) => theme.customColors.lightBg,
          border: (theme) =>
            `1px solid ${theme.customColors.lightBorderSubtle}`,
          borderRadius: '16px',
          overflow: 'hidden',
        }}>
        {headlines.map((article) => (
          <Box key={article.link}>
            <Box
              component="a"
              href={addUtmParams(article.link, 'home-news')}
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                display: 'block',
                px: 3,
                py: 2.5,
                textDecoration: 'none',
                transition: 'background 0.2s',
                '&:hover': {
                  background: (theme) => `${theme.palette.primary.main}08`,
                },
              }}>
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 0.5,
                }}>
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 700,
                    color: (theme) =>
                      SOURCE_COLORS[article.source] ??
                      theme.customColors.lightAccent,
                  }}>
                  {article.sourceName}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: (theme) => theme.customColors.lightTextSecondary,
                    whiteSpace: 'nowrap',
                  }}>
                  {formatNewsDate(article.pubDate)}
                </Typography>
              </Stack>
              <Typography
                variant="subtitle2"
                component="h3"
                sx={{
                  fontWeight: 700,
                  lineHeight: 1.5,
                  color: (theme) => theme.customColors.lightText,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}>
                {article.title}
              </Typography>
            </Box>
            <Divider
              sx={{
                borderColor: (theme) => theme.customColors.lightBorderSubtle,
              }}
            />
          </Box>
        ))}

        <Button
          component={Link}
          href="/news"
          fullWidth
          endIcon={<ArrowForwardIcon />}
          sx={{
            py: 1.5,
            borderRadius: 0,
            color: (theme) => theme.customColors.lightAccent,
            '&:hover': {
              background: (theme) => `${theme.customColors.lightAccent}11`,
            },
          }}>
          View all news
        </Button>
      </Box>
    </Box>
  )
}
