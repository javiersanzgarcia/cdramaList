import { useRef } from 'react'

import { discoverSeriesUpdates } from '@/features/discovery/services/seriesUpdates'
import { YouTubeError } from '@/features/discovery/services/youtubeApi'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import { APP_CONFIGURATION } from '@/config/appConfiguration'
import {
  FAVORITES_MAX_GLOBAL_SEARCHES,
  YOUTUBE_CHANNEL_FALLBACK,
  YOUTUBE_FAVORITES_QUOTA_STOP,
  YOUTUBE_FAVORITES_SUPER_QUOTA_STOP
} from '@/features/discovery/services/constants'
import { getYouTubeUsage } from '@/features/discovery/services/youtubeUsage'
import {
  filterRemovedParts,
  mergeParts,
  reconcileCompletedStatus,
  selectFavoritesForRefresh
} from '@/features/series/services/series'
import { shouldRedetectOriginCountry } from '@/features/series/services/origin'
import { t } from '@/i18n'

import type { Dispatch, SetStateAction } from 'react'
import type { ChapterCandidate, SeriesRefreshResult } from '@/features/discovery/types'
import type { RefreshFavoritesResult, Series } from '@/features/series/types'
import type { DriveSync } from '@/features/sync/types'

interface UseSeriesRefreshActionsOptions {
  series: Series[]
  setSeries: Dispatch<SetStateAction<Series[]>>
  drive: Pick<DriveSync, 'connected' | 'syncNow'>
}

export function useSeriesRefreshActions({
  series,
  setSeries,
  drive
}: UseSeriesRefreshActionsOptions) {
  const { apiKey, youtubeConfigured } = useYouTubeConfiguration()
  const { semanticEndpoint } = APP_CONFIGURATION
  const favoritesRunningRef = useRef(false)

  function updateSeries(updater: (current: Series[]) => Series[]) {
    setSeries((current) => updater(current))
  }

  async function handleRefreshSeries(
    item: Series,
    options: { deep?: boolean } = {}
  ): Promise<SeriesRefreshResult> {
    if (!youtubeConfigured) {
      throw new Error(t('series.refresh_actions.youtube_not_configured'))
    }

    const update = await discoverSeriesUpdates(item, apiKey, semanticEndpoint, options)
    const learnedPlaylistId = Boolean(update.playlistId && update.playlistId !== item.playlistId)
    const learnedPlaylistCheck = Boolean(
      update.playlistCheckedAt && update.playlistCheckedAt !== item.playlistCheckedAt
    )
    const learnedFingerprint = !item.semanticFingerprint && Boolean(update.semanticFingerprint)
    const learnedOrigin =
      shouldRedetectOriginCountry(item.originCountry, item.originCountryManual) &&
      Boolean(update.originCountry && update.originCountry !== 'unknown')

    if (
      update.added.length === 0 &&
      !learnedPlaylistId &&
      !learnedPlaylistCheck &&
      !learnedFingerprint &&
      !learnedOrigin &&
      !update.titlesUpdated
    ) {
      return {
        added: 0,
        candidates: update.candidates,
        totalCandidates: update.totalCandidates,
        parts: update.parts,
        warnings: update.warnings,
        synced: false,
        quotaExceeded: update.quotaExceeded
      }
    }

    let nextSeries: Series[] = series
    updateSeries((current) => {
      nextSeries = current.map((existing) => {
        if (existing.id !== item.id || existing.deletedAt) return existing

        const parts = filterRemovedParts(
          mergeParts(existing.parts, update.parts),
          existing.removedParts
        )

        return {
          ...existing,
          channelId: existing.channelId ?? update.channelId,
          channelTitle:
            existing.channelTitle === YOUTUBE_CHANNEL_FALLBACK && update.channelTitle
              ? update.channelTitle
              : existing.channelTitle,
          channelUrl: existing.channelUrl ?? update.channelUrl,
          playlistId: existing.playlistId ?? update.playlistId,
          playlistCheckedAt: update.playlistCheckedAt ?? existing.playlistCheckedAt,
          parts,
          originCountry: shouldRedetectOriginCountry(
            existing.originCountry,
            existing.originCountryManual
          )
            ? (update.originCountry ?? existing.originCountry)
            : existing.originCountry,
          status:
            update.added.length > 0
              ? reconcileCompletedStatus(existing.status, existing.watched, parts)
              : existing.status,
          semanticFingerprint: update.semanticFingerprint ?? existing.semanticFingerprint,
          updatedAt: Date.now()
        }
      })
      return nextSeries
    })

    const synced = drive.connected ? await drive.syncNow(nextSeries) : false

    return {
      added: update.added.length,
      candidates: update.candidates,
      totalCandidates: update.totalCandidates,
      parts: nextSeries.find((existing) => existing.id === item.id)?.parts ?? update.parts,
      warnings: update.warnings,
      synced,
      quotaExceeded: update.quotaExceeded
    }
  }

  function discardCandidate(item: Series, videoId: string) {
    updateSeries((current) =>
      current.map((existing) =>
        existing.id === item.id
          ? {
              ...existing,
              discardedCandidates: [
                ...new Set([...(existing.discardedCandidates ?? []), videoId])
              ],
              updatedAt: Date.now()
            }
          : existing
      )
    )
  }

  async function handleRefreshFavorites(): Promise<RefreshFavoritesResult> {
    if (favoritesRunningRef.current) {
      return {
        updatedIds: [],
        candidatesById: {},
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

    favoritesRunningRef.current = true

    try {
      if (!youtubeConfigured) {
        throw new Error(t('series.refresh_actions.youtube_not_configured'))
      }

      if (drive.connected) {
        try {
          await drive.syncNow()
        } catch (cause) {
          console.warn('[cdramalist]', cause)
        }
      }

      const favorites = series.filter((item) => item.favorite && !item.deletedAt)
      if (favorites.length === 0) {
        return {
          updatedIds: [],
          candidatesById: {},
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

      const selection = selectFavoritesForRefresh(favorites)
      const { selected, skipped, remaining } = selection
      if (selected.length === 0) {
        return {
          updatedIds: [],
          candidatesById: {},
          failed: 0,
          warnings: [],
          syncFailed: false,
          skipped,
          remaining: 0,
          pendingRegular: selection.remaining,
          reviewed: 0,
          reviewedSuper: 0,
          reviewedRegular: 0,
          totalSuper: selection.totalSuper,
          totalRegular: selection.totalRegular,
          totalFavorites: selection.totalFavorites,
          stoppedByQuota: false
        }
      }

      let next = series
      const markedById = new Map<string, Series>()
      const updatedIds: string[] = []
      const candidatesById: Record<string, ChapterCandidate[]> = {}
      const warnings = new Set<string>()
      let failed = 0
      let markedCount = 0
      let markedRegularCount = 0
      let reviewed = 0
      let reviewedSuper = 0
      let reviewedRegular = 0
      let quotaReached = false
      let stoppedByQuota = false

      for (const [index, favorite] of selected.entries()) {
        if (index > 0) {
          await new Promise((resolve) => {
            setTimeout(resolve, 250)
          })
        }
        const current = next.find((item) => item.id === favorite.id) ?? favorite
        const isSuper = Boolean(current.favorite && current.superFavorite)
        const usage = getYouTubeUsage()
        const quotaLimit = isSuper
          ? YOUTUBE_FAVORITES_SUPER_QUOTA_STOP
          : YOUTUBE_FAVORITES_QUOTA_STOP
        if (usage.count >= quotaLimit) {
          stoppedByQuota = true
          break
        }
        const refreshedAt = Date.now()
        reviewed += 1
        if (isSuper) {
          reviewedSuper += 1
        } else {
          reviewedRegular += 1
        }

        try {
          const update = await discoverSeriesUpdates(current, apiKey, semanticEndpoint, {
            maxGlobalSearches: FAVORITES_MAX_GLOBAL_SEARCHES
          })

          for (const warning of update.warnings) warnings.add(warning)

          const hasNews = update.added.length > 0 || update.candidates.length > 0
          const learnedPlaylistId = Boolean(
            update.playlistId && update.playlistId !== current.playlistId
          )
          const learnedPlaylistCheck = Boolean(
            update.playlistCheckedAt && update.playlistCheckedAt !== current.playlistCheckedAt
          )
          const learnedFingerprint =
            !current.semanticFingerprint && Boolean(update.semanticFingerprint)
          const learnedOrigin =
            shouldRedetectOriginCountry(current.originCountry, current.originCountryManual) &&
            Boolean(update.originCountry && update.originCountry !== 'unknown')
          const hasChanges =
            hasNews ||
            learnedPlaylistId ||
            learnedPlaylistCheck ||
            learnedFingerprint ||
            learnedOrigin ||
            update.titlesUpdated
          const parts = hasChanges
            ? filterRemovedParts(mergeParts(current.parts, update.parts), current.removedParts)
            : current.parts
          const shouldMark = !update.quotaExceeded
          const merged: Series = {
            ...current,
            ...(hasChanges
              ? {
                  channelId: current.channelId ?? update.channelId,
                  channelTitle:
                    current.channelTitle === YOUTUBE_CHANNEL_FALLBACK && update.channelTitle
                      ? update.channelTitle
                      : current.channelTitle,
                  channelUrl: current.channelUrl ?? update.channelUrl,
                  playlistId: current.playlistId ?? update.playlistId,
                  playlistCheckedAt:
                    update.playlistCheckedAt ?? current.playlistCheckedAt,
                  parts,
                  originCountry: shouldRedetectOriginCountry(
                    current.originCountry,
                    current.originCountryManual
                  )
                    ? (update.originCountry ?? current.originCountry)
                    : current.originCountry,
                  status:
                    update.added.length > 0
                      ? reconcileCompletedStatus(current.status, current.watched, parts)
                      : current.status,
                  semanticFingerprint:
                    update.semanticFingerprint ?? current.semanticFingerprint,
                  updatedAt: Date.now()
                }
              : {}),
            ...(shouldMark ? { lastFavoritesRefreshAt: refreshedAt } : {})
          }

          if (hasChanges || shouldMark) {
            next = next.map((item) => (item.id === current.id ? merged : item))
            markedById.set(current.id, merged)
          }
          if (shouldMark) {
            markedCount += 1
            if (!(current.favorite && current.superFavorite)) {
              markedRegularCount += 1
            }
          }

          if (hasNews) {
            updatedIds.push(current.id)
            candidatesById[current.id] = update.candidates
          }
          if (update.quotaExceeded) quotaReached = true
        } catch (caught) {
          failed += 1
          if (caught instanceof YouTubeError && caught.reason === 'quotaExceeded') {
            quotaReached = true
            warnings.add(t('series.refresh_actions.quota_exceeded'))
          }
        }

        if (quotaReached) break
      }

      let syncFailed = false
      if (markedById.size > 0) {
        let nextSeries: Series[] = series
        updateSeries((current) => {
          nextSeries = current.map((item) => markedById.get(item.id) ?? item)
          return nextSeries
        })
        if (drive.connected) {
          syncFailed = !(await drive.syncNow(nextSeries))
        }
      }

      return {
        updatedIds,
        candidatesById,
        failed,
        warnings: [...warnings],
        syncFailed,
        skipped,
        remaining: remaining + (selected.length - markedCount),
        pendingRegular: remaining + (selection.selectedRegular - markedRegularCount),
        reviewed,
        reviewedSuper,
        reviewedRegular,
        totalSuper: selection.totalSuper,
        totalRegular: selection.totalRegular,
        totalFavorites: selection.totalFavorites,
        stoppedByQuota
      }
    } finally {
      favoritesRunningRef.current = false
    }
  }

  return {
    handleRefreshSeries,
    handleRefreshFavorites,
    discardCandidate
  }
}
