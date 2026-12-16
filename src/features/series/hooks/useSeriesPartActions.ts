import { useRef } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { ChapterCandidate } from '@/features/discovery/types'
import { candidateToPart } from '@/features/discovery/services/youtubeDrafts'
import {
  fetchVideosByIds,
  getVideoAvailability
} from '@/features/discovery/services/youtubeApi'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import { sortParts } from '@/features/series/services/parts'
import {
  applyPartDurations,
  clearRemovedParts,
  learnKeywordConfidence,
  reconcileCompletedStatus
} from '@/features/series/services/series'
import type { Series } from '@/features/series/types'
import type { DriveSync } from '@/features/sync/types'
import type { PlayerState } from '@/types/app'
import { useAppStore } from '@/store/appStore'
import { appendHistory, createHistoryEntry } from '@/features/series/services/history'

interface UseSeriesPartActionsOptions {
  series: Series[]
  setSeries: Dispatch<SetStateAction<Series[]>>
  drive: Pick<DriveSync, 'connected' | 'syncNow'>
  setSelectedSeriesId: Dispatch<SetStateAction<string | null>>
  setPlayer: Dispatch<SetStateAction<PlayerState | null>>
  setAddTargetId: Dispatch<SetStateAction<string | null>>
  setAddOpen: Dispatch<SetStateAction<boolean>>
}

export function useSeriesPartActions({
  series,
  setSeries,
  drive,
  setSelectedSeriesId,
  setPlayer,
  setAddTargetId,
  setAddOpen
}: UseSeriesPartActionsOptions) {
  const { apiKey, youtubeConfigured } = useYouTubeConfiguration()
  const setHistory = useAppStore((state) => state.setHistory)
  const durationAttemptsRef = useRef(new Set<string>())

  function updateSeries(updater: (current: Series[]) => Series[]) {
    setSeries((current) => updater(current))
  }

  async function fillMissingDurations(item: Series): Promise<void> {
    if (!youtubeConfigured) return

    const missing = item.parts.filter(
      (part) =>
        (part.durationSeconds == null ||
          (!part.channelId && !part.channelUrl && !part.channelTitle)) &&
        !durationAttemptsRef.current.has(part.videoId)
    )
    if (missing.length === 0) return

    const videoIds = missing.map((part) => part.videoId)
    for (const videoId of videoIds) durationAttemptsRef.current.add(videoId)

    try {
      const metas = await fetchVideosByIds(videoIds, apiKey)
      if (metas.size === 0) return

      updateSeries((current) =>
        current.map((existing) =>
          existing.id === item.id ? applyPartDurations(existing, metas) : existing
        )
      )
    } catch (error) {
      console.warn('[cdramalist]', error)
      for (const videoId of videoIds) {
        durationAttemptsRef.current.delete(videoId)
      }
    }
  }

  async function handleAddCandidate(
    item: Series,
    candidate: ChapterCandidate,
    options: { partNumber?: number; isFinal?: boolean }
  ): Promise<{ synced: boolean }> {
    if (item.parts.some((part) => part.videoId === candidate.videoId)) {
      return { synced: false }
    }

    const part = candidateToPart(candidate, options)
    let nextSeries: Series[] = series
    updateSeries((current) => {
      nextSeries = current.map((existing) => {
        if (existing.id !== item.id || existing.deletedAt) return existing
        if (existing.parts.some((current) => current.videoId === part.videoId)) {
          return existing
        }

        const nextParts = sortParts([...existing.parts, part])

        return {
          ...existing,
          parts: nextParts,
          removedParts: clearRemovedParts(existing.removedParts, [part.videoId]),
          discardedCandidates: (existing.discardedCandidates ?? []).filter(
            (videoId) => videoId !== part.videoId
          ),
          status: reconcileCompletedStatus(existing.status, existing.watched, nextParts),
          keywordConfidence: learnKeywordConfidence(existing.keywordConfidence, [
            candidate.title,
            ...(candidate.descriptionTitle ? [candidate.descriptionTitle] : [])
          ]),
          updatedAt: Date.now()
        }
      })
      return nextSeries
    })

    const synced = drive.connected ? await drive.syncNow(nextSeries) : false
    setHistory((current) =>
      appendHistory(
        current,
        createHistoryEntry(
          item.id,
          item.title,
          'added',
          `Se añadió «${candidate.title}».`
        )
      )
    )
    return { synced }
  }

  async function checkPartsAvailability(
    item: Series
  ): Promise<{ checked: number; removed: number; deleted: boolean }> {
    const ids = item.parts.map((part) => part.videoId)
    if (ids.length === 0) return { checked: 0, removed: 0, deleted: false }

    const availability = await getVideoAvailability(ids, apiKey)
    const unavailableIds = ids.filter((id) => availability.get(id) === 'unavailable')
    const removedSet = new Set(unavailableIds)
    const removed = unavailableIds.length
    const remainingCount = item.parts.filter((part) => !removedSet.has(part.videoId)).length
    const deleted = removed > 0 && remainingCount === 0
    const now = Date.now()

    updateSeries((current) =>
      current.map((existing) => {
        if (existing.id !== item.id || existing.deletedAt) return existing

        const parts = existing.parts
          .map((part) => {
            const status = availability.get(part.videoId)
            if (status === 'available' && part.unavailable) {
              return { ...part, unavailable: undefined }
            }
            if (status === 'unavailable' && !part.unavailable) {
              return { ...part, unavailable: true }
            }
            return part
          })
          .filter((part) => !removedSet.has(part.videoId))

        const changedParts =
          parts.length !== existing.parts.length ||
          parts.some((part, index) => part !== existing.parts[index])
        if (!changedParts) return existing

        const watched = existing.watched.filter((id) => !removedSet.has(id))
        const removedParts = { ...(existing.removedParts ?? {}) }
        for (const videoId of unavailableIds) removedParts[videoId] = now

        const base = {
          ...existing,
          parts,
          watched,
          removedParts,
          discardedCandidates: [
            ...new Set([...(existing.discardedCandidates ?? []), ...unavailableIds])
          ],
          status: reconcileCompletedStatus(existing.status, watched, parts),
          updatedAt: now
        }

        if (parts.length === 0) {
          return { ...base, deletedAt: now }
        }

        return base
      })
    )

    if (deleted) {
      setSelectedSeriesId((current) => (current === item.id ? null : current))
      setPlayer((current) => (current?.seriesId === item.id ? null : current))
      setAddTargetId((current) => (current === item.id ? null : current))
      setAddOpen(false)
    }

    return { checked: ids.length, removed, deleted }
  }

  return {
    fillMissingDurations,
    handleAddCandidate,
    checkPartsAvailability
  }
}
