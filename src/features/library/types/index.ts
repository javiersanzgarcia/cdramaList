import type { SeriesOriginCountry } from '@/features/series/types'

export interface FavoritesRefreshResult {
  updated: number
  failed: number
  warnings: string[]
  syncFailed: boolean
  skipped: number
  remaining: number
  reviewed: number
}

export interface AdvancedSearchFilters {
  channel: string
  country: SeriesOriginCountry | 'all'
  yearFrom: string
  yearTo: string
  minDuration: string
  maxDuration: string
  rating: string
}

export type LibraryViewMode = 'cards' | 'compact' | 'table'

export interface SeriesCollection {
  id: string
  name: string
  seriesIds: string[]
  createdAt: number
  updatedAt: number
  deletedAt?: number
}

export interface FavoritesMessage {
  kind: 'info' | 'error'
  text: string
}
