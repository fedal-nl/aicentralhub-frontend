'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Box,
  Container,
  Typography,
  Button,
  Chip,
  Stack,
  Pagination,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ToolsGrid from './ToolsGrid'
import ToolIndex from './ToolIndex'
import {
  ListingIntro,
  ListingComparisonTable,
  ListingGuide,
} from './ListingContent'
import type { ListingContent } from '@/content/listingContent'
import ToolGridSkeleton from '@/components/skeletons/ToolGridSkeleton'
import { activeChipSx, inactiveChipSx, paginationSx } from './listingStyles'
import { Category, Subcategory, Tool, ToolIndexEntry } from '@/types/tool'

interface Props {
  cat: Category
  subcategory: Subcategory
  initialTools: Tool[]
  totalCount: number
  toolIndex: ToolIndexEntry[]
  content?: ListingContent
}

export default function SubcategoryPageClient({
  cat,
  subcategory,
  initialTools,
  totalCount,
  toolIndex,
  content,
}: Props) {
  const [tools, setTools] = useState<Tool[]>(initialTools)
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const perPage = 24
  const totalPages = Math.ceil(totalCount / perPage)

  const fetchTools = async (newPage: number) => {
    setLoading(true)
    try {
      const query = new URLSearchParams()
      query.set('category', cat.name)
      query.set('subcategory', subcategory.name)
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
        py: 6,
      }}>
      <Container maxWidth="xl">
        <Button
          component={Link}
          href={`/ai-tools/${cat.slug}`}
          startIcon={<ArrowBackIcon />}
          sx={{
            color: (theme) => theme.customColors.lightTextSecondary,
            mb: 4,
            '&:hover': { color: 'primary.main' },
          }}>
          {cat.name}
        </Button>

        <Box sx={{ mb: 6 }}>
          <Typography
            variant="overline"
            sx={{
              color: (theme) => theme.customColors.lightAccent,
              fontWeight: 700,
              letterSpacing: '0.15em',
            }}>
            {cat.name}
          </Typography>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 800,
              color: (theme) => theme.customColors.lightText,
              mt: 0.5,
            }}>
            {content?.heading ?? `${subcategory.name} AI Tools`}
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              mt: 1,
            }}>
            {subcategory.count.toLocaleString()} tools in this subcategory
          </Typography>
          <ListingIntro content={content} />

          {/* Links to the parent category and sibling subcategories */}
          {cat.subcategories.length > 1 && (
            <Stack
              direction="row"
              spacing={1}
              sx={{ flexWrap: 'wrap', gap: 1, mt: 3 }}>
              <Chip
                component={Link}
                href={`/ai-tools/${cat.slug}`}
                clickable
                label={`All ${cat.name} (${cat.count.toLocaleString()})`}
                sx={inactiveChipSx}
              />
              {cat.subcategories.map((sub) =>
                sub.slug === subcategory.slug ? (
                  <Chip
                    key={sub.slug}
                    label={`${sub.name} (${sub.count})`}
                    sx={activeChipSx}
                  />
                ) : (
                  <Chip
                    key={sub.slug}
                    component={Link}
                    href={`/ai-tools/${cat.slug}/${sub.slug}`}
                    clickable
                    label={`${sub.name} (${sub.count})`}
                    sx={inactiveChipSx}
                  />
                ),
              )}
            </Stack>
          )}
        </Box>

        {loading ? (
          <ToolGridSkeleton count={perPage} />
        ) : (
          <ToolsGrid tools={tools} />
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

        <ListingComparisonTable content={content} />

        <ListingGuide content={content} />

        <ToolIndex
          title={`All ${subcategory.name} AI tools (A–Z)`}
          tools={toolIndex}
        />
      </Container>
    </Box>
  )
}
