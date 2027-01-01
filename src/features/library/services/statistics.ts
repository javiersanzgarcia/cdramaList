import { seriesStatus, watchedCount } from '@/features/series/services/series'

import type { Series } from '@/features/series/types'

export interface LibraryStatistics {
  seriesCount: number
  completedSeries: number
  watchedParts: number
  totalParts: number
  watchedSeconds: number
  favoriteSeries: number
  countries: number
  averageRating: number | null
}

export function calculateLibraryStatistics(series: Series[]): LibraryStatistics {
  const active = series.filter((item) => !item.deletedAt)
  const ratings = active
    .map((item) => item.rating)
    .filter((rating): rating is number => typeof rating === 'number')
  const watchedSeconds = active.reduce(
    (total, item) =>
      total +
      item.parts.reduce(
        (sum, part) =>
          sum + (item.watched.includes(part.videoId) ? (part.durationSeconds ?? 0) : 0),
        0
      ),
    0
  )

  return {
    seriesCount: active.length,
    completedSeries: active.filter((item) => seriesStatus(item) === 'completed').length,
    watchedParts: active.reduce((total, item) => total + watchedCount(item), 0),
    totalParts: active.reduce((total, item) => total + item.parts.length, 0),
    watchedSeconds,
    favoriteSeries: active.filter((item) => item.favorite).length,
    countries: new Set(
      active
        .map((item) => item.originCountry)
        .filter((country) => country && country !== 'unknown')
    ).size,
    averageRating:
      ratings.length > 0
        ? ratings.reduce((total, rating) => total + rating, 0) / ratings.length
        : null
  }
}
