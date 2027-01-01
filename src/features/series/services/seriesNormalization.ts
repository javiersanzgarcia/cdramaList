import { normalizeSemanticFingerprint } from '@/features/discovery/services/semanticAi'
import { getVideoAvailability } from '@/features/discovery/services/youtubeApi'
import {
  YOUTUBE_CHANNEL_FALLBACK,
  YOUTUBE_VIDEO_FALLBACK_TITLE
} from '@/features/discovery/services/constants'
import { keepOnlyLastFinal } from '@/features/series/services/parts'
import {
  detectSeriesOriginCountry,
  normalizeOriginCountry,
  shouldRedetectOriginCountry
} from '@/features/series/services/origin'
import {
  MAX_PART_DESCRIPTION_LENGTH,
  MAX_SERIES_NOTE_LENGTH,
  MAX_SERIES_RATING,
  DELETED_SERIES_TTL
} from '@/features/series/services/constants'
import { normalizeTagIds } from '@/features/tags/services/tags'
import {
  normalizeAliases,
  normalizeDiscardedCandidates,
  normalizeKeywordConfidence,
  normalizeRemovedParts
} from '@/features/series/services/seriesMetadata'
import { normalizePlaybackPosition } from '@/features/series/services/seriesPlayback'
import { t } from '@/i18n'

import type { Series } from '@/features/series/types'

export function isSeries(value: unknown): value is Series {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    Array.isArray(item.parts) &&
    Array.isArray(item.watched)
  )
}

export function normalizeSeries(value: Series): Series {
  const now = Date.now()
  const title = value.title.trim() || t('series.normalization.untitled_fallback')
  const aliases = normalizeAliases(value.aliases)
  const favorite = Boolean(value.favorite)
  const superFavorite = favorite && value.superFavorite === true
  const channelTitle = value.channelTitle || YOUTUBE_CHANNEL_FALLBACK
  const parts = keepOnlyLastFinal(
    value.parts
      .filter((part) => part && typeof part.videoId === 'string' && part.videoId.length > 0)
      .map((part) => ({
        videoId: part.videoId,
        title:
          typeof part.title === 'string' && part.title.length > 0
            ? part.title
            : YOUTUBE_VIDEO_FALLBACK_TITLE,
        description:
          typeof part.description === 'string'
            ? part.description.slice(0, MAX_PART_DESCRIPTION_LENGTH)
            : undefined,
        partNumber: typeof part.partNumber === 'number' ? part.partNumber : undefined,
        totalParts: typeof part.totalParts === 'number' ? part.totalParts : undefined,
        sortOrder:
          typeof part.sortOrder === 'number' &&
          Number.isFinite(part.sortOrder) &&
          part.sortOrder >= 0
            ? part.sortOrder
            : undefined,
        isFinal: Boolean(part.isFinal),
        durationSeconds:
          typeof part.durationSeconds === 'number' ? part.durationSeconds : undefined,
        publishedAt: typeof part.publishedAt === 'string' ? part.publishedAt : undefined,
        thumbnail: typeof part.thumbnail === 'string' ? part.thumbnail : undefined,
        channelId:
          typeof part.channelId === 'string' && part.channelId.trim()
            ? part.channelId.trim()
            : undefined,
        channelTitle:
          typeof part.channelTitle === 'string' && part.channelTitle.trim()
            ? part.channelTitle.trim()
            : undefined,
        channelUrl:
          typeof part.channelUrl === 'string' && part.channelUrl.trim()
            ? part.channelUrl.trim()
            : undefined,
        unavailable: part.unavailable === true ? true : undefined,
        playback: normalizePlaybackPosition(part.playback),
        addedAt: typeof part.addedAt === 'number' ? part.addedAt : now
      }))
  )

  const storedOriginCountry = normalizeOriginCountry(value.originCountry)
  const originCountryManual = value.originCountryManual === true
  const originCountry = shouldRedetectOriginCountry(storedOriginCountry, originCountryManual)
    ? detectSeriesOriginCountry({ title, aliases, channelTitle, parts })
    : storedOriginCountry
  const rating =
    typeof value.rating === 'number' &&
    Number.isInteger(value.rating) &&
    value.rating >= 1 &&
    value.rating <= MAX_SERIES_RATING
      ? value.rating
      : undefined
  const note =
    typeof value.note === 'string' && value.note.trim()
      ? value.note.trim().slice(0, MAX_SERIES_NOTE_LENGTH)
      : undefined

  return {
    id: value.id,
    title,
    aliases,
    originCountry,
    originCountryManual,
    keywordConfidence: normalizeKeywordConfidence(value.keywordConfidence),
    semanticFingerprint: normalizeSemanticFingerprint(value.semanticFingerprint),
    channelId: value.channelId,
    channelTitle,
    channelUrl: value.channelUrl,
    playlistId:
      typeof value.playlistId === 'string' && value.playlistId.trim()
        ? value.playlistId.trim()
        : undefined,
    thumbnail: value.thumbnail,
    parts,
    watched: value.watched.filter((id) => typeof id === 'string'),
    favorite,
    superFavorite,
    tagIds: normalizeTagIds(value.tagIds),
    status:
      value.status === 'watching' || value.status === 'planned' || value.status === 'completed'
        ? value.status
        : undefined,
    discardedCandidates: normalizeDiscardedCandidates(value.discardedCandidates),
    removedParts: normalizeRemovedParts(value.removedParts),
    createdAt: typeof value.createdAt === 'number' ? value.createdAt : now,
    updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : now,
    lastOpenedAt: typeof value.lastOpenedAt === 'number' ? value.lastOpenedAt : undefined,
    lastWatchedAt: typeof value.lastWatchedAt === 'number' ? value.lastWatchedAt : undefined,
    lastFavoritesRefreshAt:
      typeof value.lastFavoritesRefreshAt === 'number'
        ? value.lastFavoritesRefreshAt
        : undefined,
    playlistCheckedAt:
      typeof value.playlistCheckedAt === 'number' &&
      Number.isFinite(value.playlistCheckedAt)
        ? value.playlistCheckedAt
        : undefined,
    deletedAt: typeof value.deletedAt === 'number' ? value.deletedAt : undefined,
    rating,
    note
  }
}

export function pruneDeletedSeries(
  series: Series[],
  maxAgeMs: number = DELETED_SERIES_TTL,
  now: number = Date.now()
): Series[] {
  const kept = series.filter(
    (item) => item.deletedAt == null || now - item.deletedAt < maxAgeMs
  )
  return kept.length === series.length ? series : kept
}

export async function cleanupUnavailableVideos(
  series: Series[],
  apiKey: string
): Promise<{ series: Series[]; removedIds: string[]; markedParts: number }> {
  const active = series.filter((item) => !item.deletedAt)
  if (active.length === 0) return { series, removedIds: [], markedParts: 0 }

  const ids = active.flatMap((item) => item.parts.map((part) => part.videoId))
  const availability = ids.length > 0 ? await getVideoAvailability(ids, apiKey) : new Map()
  const hasRelevant = [...availability.values()].some(
    (status) => status === 'unavailable' || status === 'available'
  )

  const removedIds: string[] = []
  let markedParts = 0
  const now = Date.now()
  let changed = false

  const next = series.map((item) => {
    if (item.deletedAt) return item

    if (item.parts.length === 0) {
      removedIds.push(item.id)
      changed = true
      return { ...item, deletedAt: now, updatedAt: now }
    }

    if (!hasRelevant) return item

    const allUnavailable = item.parts.every(
      (part) => availability.get(part.videoId) === 'unavailable'
    )
    if (allUnavailable) {
      removedIds.push(item.id)
      changed = true
      return { ...item, deletedAt: now, updatedAt: now }
    }

    let partsChanged = false
    const parts = item.parts.map((part) => {
      const status = availability.get(part.videoId)
      if (status === 'unavailable' && !part.unavailable) {
        partsChanged = true
        markedParts += 1
        return { ...part, unavailable: true }
      }
      if (status === 'available' && part.unavailable) {
        partsChanged = true
        return { ...part, unavailable: undefined }
      }
      return part
    })

    if (!partsChanged) return item
    changed = true
    return { ...item, parts, updatedAt: now }
  })

  return { series: changed ? next : series, removedIds, markedParts }
}
