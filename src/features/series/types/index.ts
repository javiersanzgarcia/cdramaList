import type { ChapterCandidate } from '@/features/discovery/types'

export type SeriesStatus = 'watching' | 'planned' | 'completed'

export type Filter = 'all' | SeriesStatus | 'favorites' | 'superfavorites' | 'untagged'

export type SeriesSort = 'recent' | 'created' | 'title' | 'progress' | 'favorites'

export type SeriesOriginCountry =
  'CN' | 'KR' | 'JP' | 'TH' | 'TR' | 'PH' | 'TW' | 'other' | 'unknown'

export interface PlaybackPosition {
  seconds: number
  updatedAt: number
}

export interface Part {
  videoId: string
  title: string
  description?: string
  partNumber?: number
  totalParts?: number
  sortOrder?: number
  isFinal?: boolean
  durationSeconds?: number
  publishedAt?: string
  thumbnail?: string
  channelId?: string
  channelTitle?: string
  channelUrl?: string
  unavailable?: boolean
  addedAt: number
  playback?: PlaybackPosition
}

export interface PartInfo {
  partNumber?: number
  totalParts?: number
  isFinal: boolean
}

export interface PartMetaPatch {
  description?: string
  durationSeconds?: number
  channelId?: string
  channelTitle?: string
  channelUrl?: string
}

export interface SeriesChannel {
  channelId?: string
  channelTitle: string
  channelUrl?: string
  parts: number
}

export interface SemanticFingerprint {
  genres: string[]
  tropes: string[]
  roles: string[]
  settings: string[]
  plotElements: string[]
}

export interface Series {
  id: string
  title: string
  aliases: string[]
  originCountry?: SeriesOriginCountry
  originCountryManual?: boolean
  keywordConfidence?: Record<string, number>
  semanticFingerprint?: SemanticFingerprint
  channelId?: string
  channelTitle: string
  channelUrl?: string
  playlistId?: string
  thumbnail?: string
  parts: Part[]
  watched: string[]
  favorite: boolean
  superFavorite?: boolean
  tagIds?: string[]
  status?: SeriesStatus
  discardedCandidates?: string[]
  removedParts?: Record<string, number>
  createdAt: number
  updatedAt: number
  lastOpenedAt?: number
  lastWatchedAt?: number
  lastFavoritesRefreshAt?: number
  playlistCheckedAt?: number
  deletedAt?: number
  rating?: number
  note?: string
}

export interface SeriesDraft {
  title: string
  channelId?: string
  channelTitle: string
  channelUrl?: string
  playlistId?: string
  thumbnail?: string
  parts: Part[]
  candidates?: ChapterCandidate[]
  source: 'playlist' | 'search' | 'manual'
  existingSeriesId?: string
  warnings: string[]
  selectedIds: string[]
  allowDuplicate?: boolean
}

export interface CandidateMessage {
  kind: 'ok' | 'error'
  text: string
}

export interface SeriesSuggestion {
  series: Series
  score: number
  reasonTagIds: string[]
}

export interface RefreshFavoritesResult {
  updatedIds: string[]
  candidatesById: Record<string, ChapterCandidate[]>
  failed: number
  warnings: string[]
  syncFailed: boolean
  skipped: number
  remaining: number
  pendingRegular: number
  reviewed: number
  reviewedSuper: number
  reviewedRegular: number
  totalSuper: number
  totalRegular: number
  totalFavorites: number
  stoppedByQuota: boolean
}

export type SeriesHistoryAction = 'created' | 'added' | 'progress' | 'moved' | 'removed'

export interface SeriesHistoryEntry {
  id: string
  seriesId: string
  seriesTitle: string
  action: SeriesHistoryAction
  detail: string
  createdAt: number
}
