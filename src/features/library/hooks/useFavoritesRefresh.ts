import { useState } from 'react'

import { t } from '@/i18n'

import type { FavoritesMessage, FavoritesRefreshResult } from '@/features/library/types'

interface UseFavoritesRefreshOptions {
  onRefreshFavorites: () => Promise<FavoritesRefreshResult>
}

interface UseFavoritesRefreshResult {
  favoritesBusy: boolean
  favoritesMessage: FavoritesMessage | null
  handleRefreshFavorites: () => Promise<void>
}

export function useFavoritesRefresh({
  onRefreshFavorites
}: UseFavoritesRefreshOptions): UseFavoritesRefreshResult {
  const [favoritesBusy, setFavoritesBusy] = useState(false)
  const [favoritesMessage, setFavoritesMessage] = useState<FavoritesMessage | null>(null)

  async function handleRefreshFavorites() {
    if (favoritesBusy) return

    setFavoritesBusy(true)
    setFavoritesMessage(null)

    try {
      const result = await onRefreshFavorites()

      const hasNotices =
        result.warnings.length > 0 ||
        result.syncFailed ||
        result.skipped > 0 ||
        result.remaining > 0 ||
        result.reviewed > 0
      if (result.updated > 0 && !hasNotices) return

      const lines: string[] = []
      const noNews = Math.max(0, result.reviewed - result.failed - result.updated)

      if (result.reviewed > 0) {
        lines.push(
          t('library.favorites_refresh.summary', {
            reviewed: result.reviewed,
            totalFavorites: result.totalFavorites,
            reviewedRegular: result.reviewedRegular,
            reviewedSuper: result.reviewedSuper
          })
        )
        lines.push(
          t('library.favorites_refresh.summary_result', {
            updated: result.updated,
            noNews,
            failed: result.failed
          })
        )
        if (result.stoppedByQuota) {
          lines.push(
            t('library.favorites_refresh.summary_stopped_quota', {
              pendingRegular: result.pendingRegular,
              pendingSuper: Math.max(0, result.totalSuper - result.reviewedSuper)
            })
          )
        } else if (result.pendingRegular > 0) {
          lines.push(
            t('library.favorites_refresh.summary_pending', {
              pendingRegular: result.pendingRegular,
              totalRegular: result.totalRegular,
              totalSuper: result.totalSuper
            })
          )
        } else {
          lines.push(t('library.favorites_refresh.summary_done_all'))
        }
      } else if (result.updated > 0) {
        lines.push(t('library.favorites_refresh.updated', { count: result.updated }))
      } else if (result.failed > 0) {
        lines.push(t('library.favorites_refresh.review_failed', { count: result.failed }))
      } else {
        lines.push(t('library.favorites_refresh.no_updates'))
      }

      if (result.skipped > 0) {
        lines.push(t('library.favorites_refresh.skipped', { count: result.skipped }))
      }
      if (result.syncFailed) {
        lines.push(t('library.favorites_refresh.sync_failed'))
      }
      lines.push(...result.warnings)

      setFavoritesMessage({
        kind: result.failed > 0 || result.syncFailed ? 'error' : 'info',
        text: lines.join(' ')
      })
    } catch (caught) {
      setFavoritesMessage({
        kind: 'error',
        text:
          caught instanceof Error
            ? caught.message
            : t('library.favorites_refresh.generic_error')
      })
    } finally {
      setFavoritesBusy(false)
    }
  }

  return { favoritesBusy, favoritesMessage, handleRefreshFavorites }
}
