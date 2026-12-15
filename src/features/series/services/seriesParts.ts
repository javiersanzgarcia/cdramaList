import type {
  Part,
  PartMetaPatch,
  Series,
  SeriesChannel,
  SeriesStatus
} from '@/features/series/types'
import { channelUrlFor } from '@/features/discovery/services/youtubeApi'
import { sortParts } from '@/features/series/services/parts'
import { pickPlaybackPosition } from '@/features/series/services/seriesPlayback'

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

export function combineRemovedParts(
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

export function keepPendingRemovals(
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

export function applyPartDurations(
  series: Series,
  metas: Map<string, PartMetaPatch>
): Series {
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
