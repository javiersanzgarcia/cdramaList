import type {
  Part,
  PartInfo,
  SemanticFingerprint,
  SeriesOriginCountry
} from '@/features/series/types'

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
  source: 'channel' | 'search'
}

export interface RankedCandidate {
  video: VideoMeta
  info: PartInfo
  source: 'channel' | 'search'
  score: number
  descriptionTitle?: string
  matchedBy: 'title' | 'description'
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
  channelId?: string
  channelTitle?: string
  channelUrl?: string
  semanticFingerprint?: SemanticFingerprint
  originCountry?: SeriesOriginCountry
  warnings: string[]
  /** La búsqueda global se detuvo por haberse agotado la cuota diaria. */
  quotaExceeded?: boolean
}

export interface SeriesRefreshResult {
  added: number
  candidates: ChapterCandidate[]
  parts: Part[]
  warnings: string[]
  synced: boolean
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
