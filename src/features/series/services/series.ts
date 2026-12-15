import type {
  Part,
  PartMetaPatch,
  Series,
  SeriesChannel,
  SeriesDraft,
  SeriesStatus
} from '@/features/series/types'
import { normalizeSemanticFingerprint } from '@/features/discovery/services/semanticAi'
import { channelUrlFor, getVideoAvailability } from '@/features/discovery/services/youtubeApi'
import {
  YOUTUBE_CHANNEL_FALLBACK,
  YOUTUBE_VIDEO_FALLBACK_TITLE
} from '@/features/discovery/services/constants'
import { keepOnlyLastFinal, sortParts } from '@/features/series/services/parts'
import { titleSimilarity } from '@/features/series/services/titleMatching'
import { normalizeTagIds } from '@/features/tags/services/tags'
import {
  detectSeriesOriginCountry,
  normalizeOriginCountry,
  shouldRedetectOriginCountry
} from '@/features/series/services/origin'
import {
  DELETED_SERIES_TTL,
  FAVORITES_REFRESH_COOLDOWN_MS,
  FAVORITES_REFRESH_MAX_SERIES,
  MAX_PART_DESCRIPTION_LENGTH,
  SERIES_MATCH_MIN_SIMILARITY,
  SERIES_MATCH_SAME_CHANNEL_SIMILARITY
} from '@/features/series/services/constants'
import {
  normalizePlaybackPosition,
  pickPlaybackPosition
} from '@/features/series/services/seriesPlayback'

export {
  clearPlaybackPositions,
  nextPartIndex,
  normalizePlaybackPosition,
  pickPlaybackPosition,
  resumeSeconds,
  setPlaybackPosition
} from '@/features/series/services/seriesPlayback'
export {
  continueWatching,
  filterSeries,
  groupSeries,
  isSeriesComplete,
  progressLabel,
  progressPercent,
  seriesStatus,
  sortSeries,
  sortSeriesByRecent,
  suggestPendingSeries,
  watchedCount
} from '@/features/series/services/seriesProgress'

export function findExistingSeries(series: Series[], draft: SeriesDraft): Series | undefined {
  if (draft.existingSeriesId) {
    return series.find((item) => item.id === draft.existingSeriesId)
  }

  const draftIds = new Set(draft.parts.map((part) => part.videoId))
  const byPart = series.find((item) => item.parts.some((part) => draftIds.has(part.videoId)))
  if (byPart) return byPart

  const matches = series
    .filter((item) => {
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
    thumbnail: draft.thumbnail ?? parts[0]?.thumbnail,
    parts: sortedParts,
    watched: [],
    favorite: false,
    tagIds: [],
    createdAt: now,
    updatedAt: now
  }
}

export function mergeParts(existing: Part[], incoming: Part[]): Part[] {
  const byId = new Map(existing.map((part) => [part.videoId, part]))

  for (const part of incoming) {
    const previous = byId.get(part.videoId)
    byId.set(
      part.videoId,
      previous
        ? {
            ...previous,
            ...part,
            description: part.description ?? previous.description,
            durationSeconds: part.durationSeconds ?? previous.durationSeconds,
            sortOrder: part.sortOrder ?? previous.sortOrder,
            channelId: part.channelId ?? previous.channelId,
            channelTitle: part.channelTitle ?? previous.channelTitle,
            channelUrl: part.channelUrl ?? previous.channelUrl,
            unavailable: previous.unavailable || part.unavailable ? true : undefined,
            playback: pickPlaybackPosition(previous.playback, part.playback),
            addedAt: previous.addedAt
          }
        : part
    )
  }

  return sortParts([...byId.values()])
}

export function filterRemovedParts(
  parts: Part[],
  removed: Record<string, number> | undefined
): Part[] {
  if (!removed) return parts

  const kept = parts.filter((part) => {
    const removedAt = removed[part.videoId]
    return removedAt == null || part.addedAt > removedAt
  })
  return kept.length === parts.length ? parts : kept
}

function combineRemovedParts(
  current: Record<string, number> | undefined,
  incoming: Record<string, number> | undefined
): Record<string, number> | undefined {
  const merged: Record<string, number> = { ...(current ?? {}) }

  for (const [videoId, removedAt] of Object.entries(incoming ?? {})) {
    const previous = merged[videoId]
    merged[videoId] = previous == null ? removedAt : Math.max(previous, removedAt)
  }

  return Object.keys(merged).length > 0 ? merged : undefined
}

export function clearRemovedParts(
  removed: Record<string, number> | undefined,
  videoIds: Iterable<string>
): Record<string, number> | undefined {
  if (!removed) return removed

  const cleared = new Set(videoIds)
  const result: Record<string, number> = {}
  for (const [videoId, removedAt] of Object.entries(removed)) {
    if (!cleared.has(videoId)) result[videoId] = removedAt
  }
  return Object.keys(result).length > 0 ? result : undefined
}

function keepPendingRemovals(
  removed: Record<string, number> | undefined,
  parts: Part[]
): Record<string, number> | undefined {
  if (!removed) return removed

  const lifted: string[] = []
  for (const part of parts) {
    const removedAt = removed[part.videoId]
    if (removedAt != null && part.addedAt > removedAt) lifted.push(part.videoId)
  }
  return clearRemovedParts(removed, lifted)
}

/** Aplica metadatos de un vídeo (descripción y duración) a una parte. */
export function applyPartMeta(series: Series, videoId: string, patch: PartMetaPatch): Series {
  const description = patch.description?.trim()
  const durationSeconds =
    typeof patch.durationSeconds === 'number' && patch.durationSeconds > 0
      ? patch.durationSeconds
      : undefined
  if (!description && durationSeconds == null) return series

  let changed = false
  const parts = series.parts.map((part) => {
    if (part.videoId !== videoId) return part

    const nextDescription = description || part.description
    const nextDuration = durationSeconds ?? part.durationSeconds
    if (nextDescription === part.description && nextDuration === part.durationSeconds) {
      return part
    }

    changed = true
    return {
      ...part,
      description: nextDescription,
      durationSeconds: nextDuration
    }
  })

  return changed ? { ...series, parts, updatedAt: Date.now() } : series
}

/**
 * Rellena los metadatos que falten (duración, descripción y canal) a partir de
 * lo que devuelve YouTube. No pisa datos ya guardados.
 */
export function applyPartDurations(series: Series, metas: Map<string, PartMetaPatch>): Series {
  let changed = false
  const parts = series.parts.map((part) => {
    const meta = metas.get(part.videoId)
    if (!meta) return part

    const durationSeconds = part.durationSeconds ?? meta.durationSeconds
    const description = part.description ?? meta.description
    const channelId = part.channelId ?? meta.channelId
    const channelTitle = part.channelTitle ?? meta.channelTitle
    const channelUrl = part.channelUrl ?? meta.channelUrl

    if (
      durationSeconds === part.durationSeconds &&
      description === part.description &&
      channelId === part.channelId &&
      channelTitle === part.channelTitle &&
      channelUrl === part.channelUrl
    ) {
      return part
    }

    changed = true
    return { ...part, durationSeconds, description, channelId, channelTitle, channelUrl }
  })

  return changed ? { ...series, parts, updatedAt: Date.now() } : series
}

export function collectSeriesChannels(series: Series): SeriesChannel[] {
  const byKey = new Map<string, SeriesChannel>()

  for (const part of series.parts) {
    const channelTitle = part.channelTitle?.trim()
    const channelUrl =
      part.channelUrl ?? (part.channelId ? channelUrlFor(part.channelId) : undefined)
    const key = part.channelId ?? channelUrl ?? channelTitle
    if (!key) continue

    const current = byKey.get(key)
    if (current) {
      current.parts += 1
      continue
    }

    byKey.set(key, {
      channelId: part.channelId,
      channelTitle: channelTitle || series.channelTitle,
      channelUrl,
      parts: 1
    })
  }

  if (byKey.size === 0) {
    const channelUrl =
      series.channelUrl ?? (series.channelId ? channelUrlFor(series.channelId) : undefined)
    if (series.channelTitle || channelUrl) {
      const key = series.channelId ?? channelUrl ?? series.channelTitle
      byKey.set(key, {
        channelId: series.channelId,
        channelTitle: series.channelTitle,
        channelUrl,
        parts: series.parts.length
      })
    }
  }

  return [...byKey.values()].sort(
    (a, b) => b.parts - a.parts || a.channelTitle.localeCompare(b.channelTitle)
  )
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

export function reconcileCompletedStatus(
  status: SeriesStatus | undefined,
  watched: string[],
  parts: Part[]
): SeriesStatus | undefined {
  if (status !== 'completed') return status

  const watchedIds = new Set(watched)
  const hasUnwatched = parts.some((part) => !watchedIds.has(part.videoId))
  return hasUnwatched ? undefined : status
}

import {
  combineKeywordConfidence,
  learnKeywordConfidence,
  mergeAliasesWithParts,
  normalizeAliases,
  normalizeDiscardedCandidates,
  normalizeKeywordConfidence,
  normalizeRemovedParts
} from '@/features/series/services/seriesMetadata'

export {
  learnKeywordConfidence,
  mergeAliasesWithParts,
  normalizeAliases,
  normalizeDiscardedCandidates,
  normalizeKeywordConfidence,
  normalizeRemovedParts,
  youtubeTitleAliases
} from '@/features/series/services/seriesMetadata'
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
  const title = value.title.trim() || 'Serie sin título'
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
    lastFavoritesRefreshAt:
      typeof value.lastFavoritesRefreshAt === 'number'
        ? value.lastFavoritesRefreshAt
        : undefined,
    deletedAt: typeof value.deletedAt === 'number' ? value.deletedAt : undefined
  }
}

/**
 * Elige qué favoritas se revisan en el botón masivo. Primero las que llevan más
 * tiempo sin buscarse (o nunca), y nunca más de `limit` para no agotar la cuota
 * diaria de YouTube en una sola pulsación.
 */
export function selectFavoritesForRefresh(
  favorites: Series[],
  now: number = Date.now(),
  limit = FAVORITES_REFRESH_MAX_SERIES,
  cooldownMs = FAVORITES_REFRESH_COOLDOWN_MS
): { selected: Series[]; skipped: number; remaining: number } {
  // cooldown no aplica. Las favoritas normales mantienen el límite por lote
  // para no agotar la cuota diaria de YouTube en una sola pulsación.
  const superFavorites = favorites
    .filter((item) => item.favorite && item.superFavorite)
    .sort((a, b) => (a.lastFavoritesRefreshAt ?? 0) - (b.lastFavoritesRefreshAt ?? 0))
  const regular = favorites.filter((item) => !(item.favorite && item.superFavorite))
  const pending = regular.filter(
    (item) => !item.lastFavoritesRefreshAt || now - item.lastFavoritesRefreshAt >= cooldownMs
  )
  const regularSelected = [...pending]
    .sort((a, b) => (a.lastFavoritesRefreshAt ?? 0) - (b.lastFavoritesRefreshAt ?? 0))
    .slice(0, limit)

  return {
    selected: [...superFavorites, ...regularSelected],
    skipped: regular.length - pending.length,
    remaining: pending.length - regularSelected.length
  }
}

function sameStringSet(
  current: string[] | undefined,
  incoming: string[] | undefined
): boolean {
  const left = new Set(current ?? [])
  const right = new Set(incoming ?? [])
  if (left.size !== right.size) return false
  for (const value of left) {
    if (!right.has(value)) return false
  }
  return true
}

function mergeField<T>(
  base: Series | undefined,
  current: Series,
  incoming: Series,
  newer: Series,
  pick: (series: Series) => T,
  equals: (a: T, b: T) => boolean = Object.is
): T {
  if (!base) return pick(newer)

  const currentValue = pick(current)
  const incomingValue = pick(incoming)
  const baseValue = pick(base)

  if (equals(currentValue, baseValue)) return incomingValue
  if (equals(incomingValue, baseValue)) return currentValue
  return pick(newer)
}

function mergeStatus(
  base: Series | undefined,
  current: Series,
  incoming: Series,
  newer: Series
): SeriesStatus | undefined {
  if (!base) {
    if (current.status === undefined) return incoming.status
    if (incoming.status === undefined) return current.status
    return newer.status
  }

  if (current.status === base.status) return incoming.status
  if (incoming.status === base.status) return current.status
  return newer.status
}

function mergeTagIds(
  base: Series | undefined,
  current: Series,
  incoming: Series,
  newer: Series
): string[] {
  if (!base) {
    return normalizeTagIds([...(current.tagIds ?? []), ...(incoming.tagIds ?? [])])
  }

  return normalizeTagIds(
    mergeField(base, current, incoming, newer, (item) => item.tagIds ?? [], sameStringSet)
  )
}

function mergePartsForSync(
  current: Part[],
  incoming: Part[],
  preferIncoming: boolean
): Part[] {
  const preferred = preferIncoming ? incoming : current
  const fallback = preferIncoming ? current : incoming
  const merged = mergeParts(fallback, preferred)

  const addedById = new Map<string, number>()
  for (const part of [...current, ...incoming]) {
    const previous = addedById.get(part.videoId)
    addedById.set(
      part.videoId,
      previous == null ? part.addedAt : Math.max(previous, part.addedAt)
    )
  }

  return sortParts(
    merged.map((part) => ({
      ...part,
      addedAt: addedById.get(part.videoId) ?? part.addedAt
    }))
  )
}

export function combineSeries(current: Series, incoming: Series, base?: Series): Series {
  const newer = incoming.updatedAt > current.updatedAt ? incoming : current
  const older = newer === incoming ? current : incoming
  const lastOpenedAt = Math.max(current.lastOpenedAt ?? 0, incoming.lastOpenedAt ?? 0)
  const lastFavoritesRefreshAt = Math.max(
    current.lastFavoritesRefreshAt ?? 0,
    incoming.lastFavoritesRefreshAt ?? 0
  )
  const removedParts = combineRemovedParts(current.removedParts, incoming.removedParts)
  const parts = filterRemovedParts(
    mergePartsForSync(current.parts, incoming.parts, newer === incoming),
    removedParts
  )
  const watched = [
    ...new Set(
      mergeField(base, current, incoming, newer, (item) => item.watched, sameStringSet)
    )
  ]
  const aliases = normalizeAliases(
    mergeField(base, current, incoming, newer, (item) => item.aliases ?? [], sameStringSet)
  )
  const title = mergeField(base, current, incoming, newer, (item) => item.title)
  const favorite = mergeField(base, current, incoming, newer, (item) => item.favorite)
  const superFavorite =
    favorite &&
    mergeField(base, current, incoming, newer, (item) => item.superFavorite === true)
  const tagIds = mergeTagIds(base, current, incoming, newer)
  const mergedStatus = mergeStatus(base, current, incoming, newer)
  const thumbnail =
    mergeField(base, current, incoming, newer, (item) => item.thumbnail) ?? older.thumbnail
  const channelId =
    mergeField(base, current, incoming, newer, (item) => item.channelId) ?? older.channelId
  const channelTitle = mergeField(base, current, incoming, newer, (item) => item.channelTitle)
  const channelUrl =
    mergeField(base, current, incoming, newer, (item) => item.channelUrl) ?? older.channelUrl
  const originSource =
    current.originCountryManual === true && incoming.originCountryManual !== true
      ? current
      : incoming.originCountryManual === true && current.originCountryManual !== true
        ? incoming
        : newer
  const originCountryManual = originSource.originCountryManual === true
  const mergedOriginCountry =
    mergeField(base, current, incoming, newer, (item) => item.originCountry) ??
    older.originCountry
  const originCountry = originCountryManual
    ? (originSource.originCountry ?? mergedOriginCountry ?? 'unknown')
    : shouldRedetectOriginCountry(mergedOriginCountry, false)
      ? detectSeriesOriginCountry({ title, aliases, channelTitle, parts })
      : mergedOriginCountry

  return {
    ...older,
    ...newer,
    id: current.id,
    title,
    createdAt: Math.min(current.createdAt, incoming.createdAt),
    favorite,
    superFavorite,
    tagIds,
    aliases,
    originCountry,
    originCountryManual,
    keywordConfidence: combineKeywordConfidence(
      current.keywordConfidence,
      incoming.keywordConfidence
    ),
    semanticFingerprint: newer.semanticFingerprint ?? older.semanticFingerprint,
    channelId,
    channelUrl,
    channelTitle,
    thumbnail,
    parts,
    watched,
    status: reconcileCompletedStatus(mergedStatus, watched, parts),
    discardedCandidates: [
      ...new Set([
        ...(current.discardedCandidates ?? []),
        ...(incoming.discardedCandidates ?? [])
      ])
    ],
    removedParts: keepPendingRemovals(removedParts, parts),
    updatedAt: Math.max(current.updatedAt, incoming.updatedAt),
    lastOpenedAt: lastOpenedAt > 0 ? lastOpenedAt : undefined,
    lastFavoritesRefreshAt: lastFavoritesRefreshAt > 0 ? lastFavoritesRefreshAt : undefined,
    deletedAt: earliest(current.deletedAt, incoming.deletedAt)
  }
}

function earliest(
  current: number | undefined,
  incoming: number | undefined
): number | undefined {
  if (current == null) return incoming
  if (incoming == null) return current
  return Math.min(current, incoming)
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
  series: Series[]
): Promise<{ series: Series[]; removedIds: string[]; markedParts: number }> {
  const active = series.filter((item) => !item.deletedAt)
  if (active.length === 0) return { series, removedIds: [], markedParts: 0 }

  const ids = active.flatMap((item) => item.parts.map((part) => part.videoId))
  const availability = ids.length > 0 ? await getVideoAvailability(ids) : new Map()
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

export function mergeSeriesCollections(
  local: Series[],
  remote: Series[],
  base?: Series[]
): Series[] {
  const byId = new Map(local.map((item) => [item.id, item]))
  const baseById = new Map((base ?? []).map((item) => [item.id, item]))

  for (const incoming of remote) {
    const previous = byId.get(incoming.id)
    byId.set(
      incoming.id,
      previous ? combineSeries(previous, incoming, baseById.get(incoming.id)) : incoming
    )
  }

  // Se descartan las lápidas antiguas para que no crezcan sin límite en
  return pruneDeletedSeries([...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt))
}
