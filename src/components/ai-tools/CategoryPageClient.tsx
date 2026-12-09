'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Box,
  Container,
  Typography,
  Grid,
  Chip,
  Stack,
  Divider,
  Pagination,
} from '@mui/material'
import { Category, Tool, ToolIndexEntry } from '@/types/tool'
import ToolCard from '@/components/tool/ToolCard'
import ToolGridSkeleton from '@/components/skeletons/ToolGridSkeleton'
import ToolIndex from './ToolIndex'
import { ListingIntro, ListingGuide } from './ListingContent'
import type { ListingContent } from '@/content/listingContent'
import { activeChipSx, inactiveChipSx, paginationSx } from './listingStyles'

interface Props {
  category: Category
  initialTools: Tool[]
  totalCount: number
  toolIndex: ToolIndexEntry[]
  content?: ListingContent
}

export default function CategoryPageClient({
  category,
  initialTools,
  totalCount,
  toolIndex,
  content,
}: Props) {
  const [tools, setTools] = useState<Tool[]>(initialTools)
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const perPage = 12
  const totalPages = Math.ceil(totalCount / perPage)

  const fetchTools = async (newPage: number) => {
    setLoading(true)
    try {
      const query = new URLSearchParams()
      query.set('category', category.name)
      query.set('page', String(newPage))
      query.set('page_size', String(perPage))

      const res = await fetch(`/api/tools-proxy?${query.toString()}`)
      const data = await res.json()
      setTools(data.results ?? [])
    } catch {
      // keep existing tools
    } finally {
      setLoading(false)
    }
  }

  const handlePageChange = (_: React.ChangeEvent<unknown>, value: number) => {
    setPage(value)
    fetchTools(value)
  }

  return (
    <Box
      sx={{
        background: (theme) => theme.customColors.lightBgAlt,
        minHeight: '100vh',
      }}>
      {/* Header */}
      <Box
        sx={{
          background: (theme) => theme.customColors.lightBg,
          borderBottom: (theme) =>
            `1px solid ${theme.customColors.lightBorderSubtle}`,
          py: 8,
        }}>
        <Container maxWidth="xl">
          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            <Typography
              variant="body2"
              component={Link}
              href="/categories"
              sx={{
                color: (theme) => theme.customColors.lightAccent,
                textDecoration: 'none',
                '&:hover': { textDecoration: 'underline' },
              }}>
              Categories
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: (theme) => theme.customColors.lightTextSecondary }}>
              /
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: (theme) => theme.customColors.lightTextSecondary }}>
              {category.name}
            </Typography>
          </Stack>

          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 800,
              color: (theme) => theme.customColors.lightText,
            }}>
            {content?.heading ?? `${category.name} AI Tools`}
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              mt: 1,
            }}>
            {category.count.toLocaleString()} AI tools in this category
          </Typography>
          <ListingIntro content={content} />

          <Divider
            sx={{
              borderColor: (theme) => theme.customColors.lightBorderSubtle,
              my: 3,
            }}
          />

          {/* Subcategory links. Real <a href> links (not click handlers) so
              crawlers can reach every subcategory page from here. */}
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            <Chip
              label={`All (${category.count.toLocaleString()})`}
              sx={activeChipSx}
            />
            {category.subcategories.map((sub) => (
              <Chip
                key={sub.slug}
                component={Link}
                href={`/ai-tools/${category.slug}/${sub.slug}`}
                clickable
                label={`${sub.name} (${sub.count})`}
                sx={inactiveChipSx}
              />
            ))}
          </Stack>
        </Container>
      </Box>

      {/* Tools grid */}
      <Container maxWidth="xl" sx={{ py: 6 }}>
        {loading ? (
          <ToolGridSkeleton count={12} />
        ) : tools.length === 0 ? (
          <Typography
            variant="body2"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              textAlign: 'center',
              py: 6,
            }}>
            No tools found in this category yet.
          </Typography>
        ) : (
          <Grid container spacing={2.5}>
            {tools.map((tool) => (
              <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={tool.id}>
                <ToolCard tool={tool} />
              </Grid>
            ))}
          </Grid>
        )}

        {!loading && totalPages > 1 && (
          <Stack sx={{ alignItems: 'center', mt: 6 }}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={handlePageChange}
              shape="rounded"
              sx={paginationSx}
            />
          </Stack>
        )}

        <ListingGuide content={content} />

        <ToolIndex
          title={`All ${category.name} AI tools (A–Z)`}
          tools={toolIndex}
        />
      </Container>
    </Box>
  )
}
