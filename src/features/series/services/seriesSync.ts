import {
  combineKeywordConfidence,
  normalizeAliases
} from '@/features/series/services/seriesMetadata'
import { normalizeTagIds } from '@/features/tags/services/tags'
import { detectSeriesOriginCountry } from '@/features/series/services/origin'
import { sortParts } from '@/features/series/services/parts'
import {
  combineRemovedParts,
  filterRemovedParts,
  keepPendingRemovals,
  mergeParts,
  reconcileCompletedStatus
} from '@/features/series/services/seriesParts'
import { shouldRedetectOriginCountry } from '@/features/series/services/origin'
import { pruneDeletedSeries } from '@/features/series/services/seriesNormalization'

import type { Part, Series, SeriesStatus } from '@/features/series/types'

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

function mergeSuperFavorite(
  base: Series | undefined,
  current: Series,
  incoming: Series,
  newer: Series
): boolean {
  if (!base) {
    return Boolean(current.superFavorite || incoming.superFavorite)
  }

  const baseValue = base.superFavorite === true
  const currentValue = current.superFavorite === true
  const incomingValue = incoming.superFavorite === true

  if (currentValue === baseValue) return incomingValue
  if (incomingValue === baseValue) return currentValue
  return newer.superFavorite === true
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
  const lastWatchedAt = Math.max(current.lastWatchedAt ?? 0, incoming.lastWatchedAt ?? 0)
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
  const superFavorite = favorite
    ? mergeSuperFavorite(base, current, incoming, newer)
    : false
  const tagIds = mergeTagIds(base, current, incoming, newer)
  const mergedStatus = mergeStatus(base, current, incoming, newer)
  const thumbnail =
    mergeField(base, current, incoming, newer, (item) => item.thumbnail) ?? older.thumbnail
  const channelId =
    mergeField(base, current, incoming, newer, (item) => item.channelId) ?? older.channelId
  const channelTitle = mergeField(base, current, incoming, newer, (item) => item.channelTitle)
  const channelUrl =
    mergeField(base, current, incoming, newer, (item) => item.channelUrl) ?? older.channelUrl
  const rating = mergeField(base, current, incoming, newer, (item) => item.rating)
  const note = mergeField(base, current, incoming, newer, (item) => item.note)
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
    lastWatchedAt: lastWatchedAt > 0 ? lastWatchedAt : undefined,
    lastFavoritesRefreshAt: lastFavoritesRefreshAt > 0 ? lastFavoritesRefreshAt : undefined,
    deletedAt: earliest(current.deletedAt, incoming.deletedAt),
    rating,
    note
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

  return pruneDeletedSeries([...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt))
}
