import { useState } from 'react'
import type { FavoritesMessage, FavoritesRefreshResult } from '@/features/library/types'
import { t } from '@/i18n'

interface UseFavoritesRefreshOptions {
  onRefreshFavorites: () => Promise<FavoritesRefreshResult>
}

export function useFavoritesRefresh({ onRefreshFavorites }: UseFavoritesRefreshOptions) {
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
      if (result.updated > 0) {
        lines.push(t('library.favorites_refresh.updated', { count: result.updated }))
      } else if (result.failed > 0) {
        lines.push(t('library.favorites_refresh.review_failed', { count: result.failed }))
      } else {
        lines.push(t('library.favorites_refresh.no_updates'))
      }
      if (result.reviewed > 0 && result.remaining > 0) {
        const base =
          result.reviewed === 1
            ? 'library.favorites_refresh.summary_one_pending'
            : 'library.favorites_refresh.summary_pending'
        lines.push(
          t(base, {
            count: result.remaining,
            reviewed: result.reviewed
          })
        )
      } else if (result.reviewed > 0) {
        lines.push(t('library.favorites_refresh.summary_done', { count: result.reviewed }))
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
