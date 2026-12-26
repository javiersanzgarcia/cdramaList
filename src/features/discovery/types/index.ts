import type {
  Part,
  PartInfo,
  SemanticFingerprint,
  SeriesOriginCountry
} from '@/features/series/types'

export interface YouTubeUsage {
  day: string
  count: number
  lastRequestAt?: number
}

export interface Thumbnails {
  default?: { url: string }
  medium?: { url: string }
  high?: { url: string }
  standard?: { url: string }
  maxres?: { url: string }
}

export interface VideoMeta {
  videoId: string
  title: string
  originalTitle?: string
  channelId?: string
  channelTitle: string
  channelUrl?: string
  publishedAt?: string
  description?: string
  tags?: string[]
  defaultLanguage?: string
  thumbnail?: string
  durationSeconds?: number
}

export interface ParsedYouTubeUrl {
  videoId?: string
  playlistId?: string
  channelId?: string
  channelHandle?: string
  channelUser?: string
}

export interface PlaylistData {
  playlistId: string
  title: string
  channelId: string
  channelTitle: string
  thumbnail?: string
  parts: Part[]
  truncated: boolean
}

export interface ChapterCandidate {
  videoId: string
  title: string
  description?: string
  descriptionTitle?: string
  channelId?: string
  channelTitle: string
  channelUrl?: string
  thumbnail?: string
  durationSeconds?: number
  publishedAt?: string
  partNumber?: number
  totalParts?: number
  isFinal?: boolean
  score: number
  matchedBy: 'title' | 'description'
  source: 'channel' | 'search' | 'playlist' | 'comment'
}

export interface RankedCandidate {
  video: VideoMeta
  info: PartInfo
  source: 'channel' | 'search' | 'playlist' | 'comment'
  score: number
  descriptionTitle?: string
  matchedBy: 'title' | 'description'
}

export interface CandidateRankingContext {
  durationSeconds?: number
  publishedAt?: string
  knownDurations: number[]
  knownPartNumbers: number[]
  knownPublishedAt: string[]
}

export interface CandidateState {
  numbers: Record<string, string>
  finals: Record<string, boolean>
}

export interface SeriesUpdate {
  parts: Part[]
  added: Part[]
  titlesUpdated?: boolean
  candidates: ChapterCandidate[]
  totalCandidates: number
  channelId?: string
  channelTitle?: string
  channelUrl?: string
  playlistId?: string
  playlistCheckedAt?: number
  semanticFingerprint?: SemanticFingerprint
  originCountry?: SeriesOriginCountry
  warnings: string[]
  quotaExceeded?: boolean
}

export interface SeriesRefreshResult {
  added: number
  candidates: ChapterCandidate[]
  totalCandidates: number
  parts: Part[]
  warnings: string[]
  synced: boolean
  quotaExceeded?: boolean
}

export interface SynonymCacheEntry {
  at: number
  synonyms: string[]
  notFound?: boolean
}

export interface FingerprintInput {
  id: string
  text: string
  originOnly?: boolean
}

export type VideoAvailability = 'available' | 'unavailable' | 'unknown'
