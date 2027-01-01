import {
  detectSeriesOriginCountry,
  shouldRedetectOriginCountry
} from '@/features/series/services/origin'
import { sortParts } from '@/features/series/services/parts'
import { titleSimilarity } from '@/features/series/services/titleMatching'
import {
  SERIES_MATCH_MIN_SIMILARITY,
  SERIES_MATCH_SAME_CHANNEL_SIMILARITY
} from '@/features/series/services/constants'
import {
  learnKeywordConfidence,
  mergeAliasesWithParts
} from '@/features/series/services/seriesMetadata'
import {
  clearRemovedParts,
  filterRemovedParts,
  mergeParts,
  reconcileCompletedStatus
} from '@/features/series/services/seriesParts'
import { YOUTUBE_CHANNEL_FALLBACK } from '@/features/discovery/services/constants'

import type { Part, Series, SeriesDraft } from '@/features/series/types'

function acceptedCandidateTitles(
  draft: SeriesDraft,
  parts: Part[],
  excludedIds: Set<string> = new Set()
): string[] {
  const selectedIds = new Set(parts.map((part) => part.videoId))

  return (draft.candidates ?? [])
    .filter(
      (candidate) => selectedIds.has(candidate.videoId) && !excludedIds.has(candidate.videoId)
    )
    .flatMap((candidate) =>
      [candidate.title, candidate.descriptionTitle].filter(
        (candidateTitle): candidateTitle is string => Boolean(candidateTitle)
      )
    )
}

function normalizeTitleKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim()
}

export function findExistingSeries(series: Series[], draft: SeriesDraft): Series | undefined {
  if (draft.existingSeriesId) {
    return series.find((item) => item.id === draft.existingSeriesId)
  }

  const draftIds = new Set(draft.parts.map((part) => part.videoId))
  const byPart = series.find(
    (item) => !item.deletedAt && item.parts.some((part) => draftIds.has(part.videoId))
  )
  if (byPart) return byPart

  const draftTitleKey = normalizeTitleKey(draft.title)
  const exactTitle = draftTitleKey
    ? series.find((item) => {
        if (item.deletedAt) return false
        if (normalizeTitleKey(item.title) !== draftTitleKey) return false
        if (draft.channelId && item.channelId) return draft.channelId === item.channelId
        return true
      })
    : undefined
  if (exactTitle) return exactTitle

  const matches = series
    .filter((item) => {
      if (item.deletedAt) return false
      const similarity = titleSimilarity(item.title, draft.title)
      if (similarity < SERIES_MATCH_MIN_SIMILARITY) return false

      if (draft.channelId && item.channelId) {
        return draft.channelId === item.channelId
      }

      const sameChannelName =
        !draft.channelTitle ||
        !item.channelTitle ||
        draft.channelTitle === item.channelTitle ||
        draft.channelTitle === YOUTUBE_CHANNEL_FALLBACK ||
        item.channelTitle === YOUTUBE_CHANNEL_FALLBACK

      return sameChannelName && similarity >= SERIES_MATCH_SAME_CHANNEL_SIMILARITY
    })
    .sort(
      (a, b) => titleSimilarity(b.title, draft.title) - titleSimilarity(a.title, draft.title)
    )

  return matches[0]
}

export function resolveSeriesForSave(
  series: Series[],
  draft: SeriesDraft,
  title: string
): Series | undefined {
  if (draft.existingSeriesId) {
    return series.find((item) => item.id === draft.existingSeriesId)
  }
  if (draft.allowDuplicate) return undefined
  return findExistingSeries(series, { ...draft, title })
}

export function createSeries(draft: SeriesDraft, title: string, parts: Part[]): Series {
  const now = Date.now()
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `series_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  const finalTitle = title.trim() || draft.title
  const sortedParts = sortParts(parts)
  const aliases = mergeAliasesWithParts([], parts, finalTitle)

  return {
    id,
    title: finalTitle,
    aliases,
    originCountry: detectSeriesOriginCountry({
      title: finalTitle,
      aliases,
      channelTitle: draft.channelTitle,
      parts: sortedParts
    }),
    keywordConfidence: learnKeywordConfidence({}, acceptedCandidateTitles(draft, parts)),
    channelId: draft.channelId,
    channelTitle: draft.channelTitle,
    channelUrl: draft.channelUrl,
    playlistId: draft.playlistId,
    thumbnail: draft.thumbnail ?? parts[0]?.thumbnail,
    parts: sortedParts,
    watched: [],
    favorite: false,
    tagIds: [],
    createdAt: now,
    updatedAt: now
  }
}

export function mergeSeries(
  existing: Series,
  draft: SeriesDraft,
  title: string,
  parts: Part[]
): Series {
  const selectedIds = new Set(parts.map((part) => part.videoId))
  const removedParts = clearRemovedParts(existing.removedParts, selectedIds)
  const discardedCandidates = (existing.discardedCandidates ?? []).filter(
    (videoId) => !selectedIds.has(videoId)
  )
  const mergedParts = filterRemovedParts(mergeParts(existing.parts, parts), removedParts)
  const existingPartIds = new Set(existing.parts.map((part) => part.videoId))
  const gainedParts = mergedParts.some((part) => !existingPartIds.has(part.videoId))
  const finalTitle = title.trim() || existing.title
  const aliases = mergeAliasesWithParts(existing.aliases, mergedParts, finalTitle)
  const channelTitle =
    existing.channelTitle === YOUTUBE_CHANNEL_FALLBACK && draft.channelTitle
      ? draft.channelTitle
      : existing.channelTitle

  return {
    ...existing,
    title: finalTitle,
    aliases,
    originCountry: shouldRedetectOriginCountry(
      existing.originCountry,
      existing.originCountryManual
    )
      ? detectSeriesOriginCountry({
          title: finalTitle,
          aliases,
          channelTitle,
          parts: mergedParts
        })
      : existing.originCountry,
    channelId: existing.channelId ?? draft.channelId,
    channelTitle,
    channelUrl: existing.channelUrl ?? draft.channelUrl,
    playlistId: existing.playlistId ?? draft.playlistId,
    thumbnail: existing.thumbnail ?? draft.thumbnail ?? mergedParts[0]?.thumbnail,
    parts: mergedParts,
    discardedCandidates,
    removedParts,
    status: gainedParts
      ? reconcileCompletedStatus(existing.status, existing.watched, mergedParts)
      : existing.status,
    keywordConfidence: learnKeywordConfidence(
      existing.keywordConfidence,
      acceptedCandidateTitles(draft, parts, existingPartIds)
    ),
    updatedAt: Date.now()
  }
}
