import {
  FAVORITES_REFRESH_COOLDOWN_MS,
  FAVORITES_REFRESH_MAX_SERIES
} from '@/features/series/services/constants'

import type { Series } from '@/features/series/types'

export interface FavoritesRefreshSelection {
  selected: Series[]
  skipped: number
  remaining: number
  selectedSuper: number
  selectedRegular: number
  totalSuper: number
  totalRegular: number
  totalFavorites: number
}

export function selectFavoritesForRefresh(
  favorites: Series[],
  now: number = Date.now(),
  limit = FAVORITES_REFRESH_MAX_SERIES,
  cooldownMs = FAVORITES_REFRESH_COOLDOWN_MS
): FavoritesRefreshSelection {
  const superFavorites = favorites
    .filter((item) => item.favorite && item.superFavorite)
    .sort((a, b) => (a.lastFavoritesRefreshAt ?? 0) - (b.lastFavoritesRefreshAt ?? 0))
  const regular = favorites.filter((item) => !(item.favorite && item.superFavorite))
  const pending = regular.filter(
    (item) =>
      cooldownMs <= 0 ||
      !item.lastFavoritesRefreshAt ||
      now - item.lastFavoritesRefreshAt >= cooldownMs
  )
  const regularSelected = [...pending]
    .sort((a, b) => (a.lastFavoritesRefreshAt ?? 0) - (b.lastFavoritesRefreshAt ?? 0))
    .slice(0, limit)

  return {
    selected: [...superFavorites, ...regularSelected],
    skipped: regular.length - pending.length,
    remaining: pending.length - regularSelected.length,
    selectedSuper: superFavorites.length,
    selectedRegular: regularSelected.length,
    totalSuper: superFavorites.length,
    totalRegular: regular.length,
    totalFavorites: favorites.length
  }
}
