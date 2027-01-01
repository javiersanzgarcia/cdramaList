import { useRef } from 'react'

import type { ChapterCandidate } from '@/features/discovery/types'
import type { RefreshFavoritesResult } from '@/features/series/types'

interface UseFavoritesBatchOptions {
  handleRefreshFavorites: () => Promise<RefreshFavoritesResult>
  setBusyOperation: (operation: 'series' | 'favorites') => void
  setRefreshing: (refreshing: boolean) => void
  setReviewQueue: (ids: string[]) => void
  setReviewCandidates: (candidates: Record<string, ChapterCandidate[]>) => void
  openReviewSeries: (id: string, candidates?: ChapterCandidate[]) => void
}

export function useFavoritesBatch({
  handleRefreshFavorites,
  setBusyOperation,
  setRefreshing,
  setReviewQueue,
  setReviewCandidates,
  openReviewSeries
}: UseFavoritesBatchOptions) {
  const favoritesRefreshRef = useRef(false)

  async function refreshFavorites() {
    if (favoritesRefreshRef.current) {
      return {
        updated: 0,
        failed: 0,
        warnings: [],
        syncFailed: false,
        skipped: 0,
        remaining: 0,
        pendingRegular: 0,
        reviewed: 0,
        reviewedSuper: 0,
        reviewedRegular: 0,
        totalSuper: 0,
        totalRegular: 0,
        totalFavorites: 0,
        stoppedByQuota: false
      }
    }

    favoritesRefreshRef.current = true
    setBusyOperation('favorites')
    setRefreshing(true)

    try {
      const result = await handleRefreshFavorites()
      if (result.updatedIds.length > 0) {
        setReviewCandidates(result.candidatesById)
        setReviewQueue(result.updatedIds)
        openReviewSeries(result.updatedIds[0], result.candidatesById[result.updatedIds[0]])
      }
      return {
        updated: result.updatedIds.length,
        failed: result.failed,
        warnings: result.warnings,
        syncFailed: result.syncFailed,
        skipped: result.skipped,
        remaining: result.remaining,
        pendingRegular: result.pendingRegular,
        reviewed: result.reviewed,
        reviewedSuper: result.reviewedSuper,
        reviewedRegular: result.reviewedRegular,
        totalSuper: result.totalSuper,
        totalRegular: result.totalRegular,
        totalFavorites: result.totalFavorites,
        stoppedByQuota: result.stoppedByQuota
      }
    } finally {
      favoritesRefreshRef.current = false
      setRefreshing(false)
    }
  }

  return { refreshFavorites }
}
