import { useRef } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { ChapterCandidate } from '@/features/discovery/types'
import { candidateToPart } from '@/features/discovery/services/youtubeDrafts'
import { fetchVideosByIds } from '@/features/discovery/services/youtubeApi'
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

interface UseSeriesPartActionsOptions {
  series: Series[]
  setSeries: Dispatch<SetStateAction<Series[]>>
  drive: Pick<DriveSync, 'connected' | 'syncNow'>
}

export function useSeriesPartActions({
  series,
  setSeries,
  drive
}: UseSeriesPartActionsOptions) {
  const { apiKey, youtubeConfigured } = useYouTubeConfiguration()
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
    return { synced }
  }

  return {
    fillMissingDurations,
    handleAddCandidate
  }
}
