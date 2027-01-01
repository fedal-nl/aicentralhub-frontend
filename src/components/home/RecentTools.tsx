'use client'

import Link from 'next/link'
import {
  Box,
  Container,
  Typography,
  Button,
  Stack,
  Divider,
  Grid,
} from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { Tool } from '@/types/tool'
import { NewsHeadline } from '@/types/news'
import ToolListRow from '@/components/tool/ToolListRow'
import LatestNews from '@/components/home/LatestNews'

interface RecentToolsProps {
  // null = the server-side fetch failed
  tools: Tool[] | null
  // empty = no news available; the list then takes the full width
  news: NewsHeadline[]
}

export default function RecentTools({ tools, news }: RecentToolsProps) {
  const hasNews = news.length > 0

  return (
    <Box
      sx={{
        py: 10,
        background: (theme) => theme.customColors.lightBgAlt,
        borderTop: (theme) =>
          `1px solid ${theme.customColors.lightBorderSubtle}`,
      }}>
      <Container maxWidth="xl">
        <Grid container spacing={{ xs: 8, lg: 4 }}>
          <Grid size={hasNews ? { xs: 12, lg: 8, xl: 9 } : 12}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'center' },
                mb: 5,
              }}>
              <Box>
                <Typography
                  variant="overline"
                  sx={{
                    color: (theme) => theme.customColors.lightAccent,
                    fontWeight: 700,
                    letterSpacing: '0.15em',
                  }}>
                  Fresh picks
                </Typography>
                <Typography
                  variant="h4"
                  component="h2"
                  sx={{
                    fontWeight: 800,
                    color: (theme) => theme.customColors.lightText,
                    mt: 0.5,
                  }}>
                  Recently Added
                </Typography>
              </Box>
              <Button
                component={Link}
                href="/ai-tools"
                endIcon={<ArrowForwardIcon />}
                sx={{
                  color: (theme) => theme.customColors.lightAccent,
                  mt: { xs: 2, sm: 0 },
                  '&:hover': {
                    background: (theme) =>
                      `${theme.customColors.lightAccent}11`,
                  },
                }}>
                View all tools
              </Button>
            </Stack>

            {tools === null ? (
              <Typography
                variant="body2"
                sx={{
                  color: (theme) => theme.customColors.lightTextSecondary,
                  textAlign: 'center',
                  py: 4,
                }}>
                Unable to load recently added tools right now. Please try again
                later.
              </Typography>
            ) : tools.length === 0 ? (
              <Typography
                variant="body2"
                sx={{
                  color: (theme) => theme.customColors.lightTextSecondary,
                  textAlign: 'center',
                  py: 4,
                }}>
                No tools available yet.
              </Typography>
            ) : (
              <Box
                sx={{
                  background: (theme) => theme.customColors.lightBg,
                  border: (theme) =>
                    `1px solid ${theme.customColors.lightBorderSubtle}`,
                  borderRadius: '16px',
                  overflow: 'hidden',
                }}>
                {tools.map((tool, index) => (
                  <Box key={tool.id}>
                    <ToolListRow
                      tool={tool}
                      index={index}
                      isNew
                      secondaryLabel={tool.subcategory}
                      headingComponent="h3"
                    />
                    {index < tools.length - 1 && (
                      <Divider
                        sx={{
                          borderColor: (theme) =>
                            theme.customColors.lightBorderSubtle,
                        }}
                      />
                    )}
                  </Box>
                ))}
              </Box>
            )}
          </Grid>
          {hasNews && (
            <Grid size={{ xs: 12, lg: 4, xl: 3 }}>
              <LatestNews headlines={news} />
            </Grid>
          )}
        </Grid>
      </Container>
    </Box>
  )
}
