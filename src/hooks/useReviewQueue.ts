import { useState } from 'react'

import type { ChapterCandidate } from '@/features/discovery/types'
import type { Series } from '@/features/series/types'

interface UseReviewQueueOptions {
  selectedSeriesId: string | null
  setSelectedSeriesId: (id: string | null) => void
  openSeries: (series: Series) => void
  deleteSeries: (id: string) => void
}

export function useReviewQueue({
  selectedSeriesId,
  setSelectedSeriesId,
  openSeries,
  deleteSeries
}: UseReviewQueueOptions) {
  const [reviewQueue, setReviewQueue] = useState<string[]>([])
  const [reviewCandidates, setReviewCandidates] = useState<Record<string, ChapterCandidate[]>>(
    {}
  )
  const [reviewActiveId, setReviewActiveId] = useState<string | null>(null)

  function handleNewsHandled(id: string) {
    setReviewCandidates((current) => {
      if (!(id in current)) return current
      const next = { ...current }
      delete next[id]
      return next
    })
    setReviewQueue((current) => current.filter((item) => item !== id))
  }

  function openReviewSeries(id: string, candidates?: ChapterCandidate[]) {
    setReviewActiveId(id)
    setSelectedSeriesId(id)
    if (candidates && candidates.length === 0) handleNewsHandled(id)
  }

  function openSeriesFromLibrary(item: Series) {
    openSeries(item)
    if (reviewQueue.includes(item.id) && (reviewCandidates[item.id] ?? []).length === 0) {
      handleNewsHandled(item.id)
    }
  }

  function reviewNext() {
    const current = selectedSeriesId
    const rest = current ? reviewQueue.filter((item) => item !== current) : reviewQueue
    setReviewQueue(rest)
    if (rest.length > 0) openReviewSeries(rest[0], reviewCandidates[rest[0]] ?? [])
  }

  function deleteSeriesFromReview(id: string) {
    const wasReviewActive = reviewActiveId === id || reviewQueue[0] === id
    const rest = reviewQueue.filter((item) => item !== id)

    setReviewQueue(rest)
    setReviewCandidates((current) => {
      if (!(id in current)) return current
      const next = { ...current }
      delete next[id]
      return next
    })
    deleteSeries(id)

    if (wasReviewActive) {
      if (rest.length > 0) openReviewSeries(rest[0], reviewCandidates[rest[0]] ?? [])
      else setReviewActiveId(null)
    }
  }

  const reviewRemaining =
    reviewActiveId === selectedSeriesId
      ? reviewQueue.filter((item) => item !== selectedSeriesId).length
      : 0

  return {
    reviewQueue,
    reviewCandidates,
    reviewActiveId,
    setReviewQueue,
    setReviewCandidates,
    setReviewActiveId,
    openReviewSeries,
    openSeriesFromLibrary,
    reviewNext,
    handleNewsHandled,
    deleteSeriesFromReview,
    reviewRemaining
  }
}
