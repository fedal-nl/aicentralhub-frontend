import { SxProps, Theme } from '@mui/material'

// Shared styles for the category and subcategory listing pages.

export const activeChipSx: SxProps<Theme> = {
  fontWeight: 600,
  background: (theme) => `${theme.palette.primary.main}22`,
  color: (theme) => theme.customColors.lightAccent,
  border: (theme) => `1px solid ${theme.palette.primary.main}66`,
}

export const inactiveChipSx: SxProps<Theme> = {
  cursor: 'pointer',
  background: (theme) => theme.customColors.lightChipBg,
  color: (theme) => theme.customColors.lightTextSecondary,
  border: (theme) => `1px solid ${theme.customColors.lightBorder}`,
}

export const paginationSx: SxProps<Theme> = {
  '& .MuiPaginationItem-root': {
    color: (theme) => theme.customColors.lightTextSecondary,
    border: (theme) => `1px solid ${theme.customColors.lightBorder}`,
    '&:hover': {
      background: (theme) => `${theme.palette.primary.main}22`,
      color: 'primary.main',
    },
    '&.Mui-selected': {
      background: (theme) => `${theme.palette.primary.main}33`,
      color: (theme) => theme.customColors.lightAccent,
      borderColor: (theme) => theme.palette.primary.main,
    },
  },
}
