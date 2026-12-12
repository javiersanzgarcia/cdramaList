import type { Filter, Series, SeriesSort, SeriesStatus } from '@/features/series/types'
import { statusOrder } from '@/features/series/services/status'

export function watchedCount(series: Series): number {
  return series.parts.filter((part) => series.watched.includes(part.videoId)).length
}

export function seriesStatus(series: Series): SeriesStatus {
  const total = series.parts.length
  const watched = watchedCount(series)

  if (total > 0 && watched >= total) return 'completed'

  if (series.status === 'completed') {
    if (total === 0) return 'completed'
    return watched > 0 || series.lastOpenedAt ? 'watching' : 'planned'
  }

  if (series.status) return series.status

  if (watched > 0 || series.lastOpenedAt) return 'watching'

  return 'planned'
}

export function progressPercent(series: Series): number {
  if (series.parts.length === 0) return 0
  return Math.round((watchedCount(series) / series.parts.length) * 100)
}

export function isSeriesComplete(series: Series): boolean {
  return series.parts.length > 0 && watchedCount(series) >= series.parts.length
}

export function progressLabel(series: Series): string {
  return `${watchedCount(series)}/${series.parts.length}`
}

export function filterSeries(series: Series[], query: string, filter: Filter): Series[] {
  const term = query.trim().toLowerCase()

  return series.filter((item) => {
    const matchesQuery =
      term.length === 0 ||
      item.title.toLowerCase().includes(term) ||
      (item.aliases ?? []).some((alias) => alias.toLowerCase().includes(term)) ||
      item.channelTitle.toLowerCase().includes(term)

    const matchesFilter =
      filter === 'all'
        ? true
        : filter === 'favorites'
          ? item.favorite
          : filter === 'superfavorites'
            ? item.favorite && item.superFavorite === true
            : seriesStatus(item) === filter

    return matchesQuery && matchesFilter
  })
}

export function groupSeries(series: Series[]): Record<SeriesStatus, Series[]> {
  const groups: Record<SeriesStatus, Series[]> = {
    watching: [],
    planned: [],
    completed: []
  }

  for (const item of series) {
    groups[seriesStatus(item)].push(item)
  }

  for (const status of statusOrder) {
    groups[status].sort(
      (a, b) => (b.lastOpenedAt ?? b.updatedAt) - (a.lastOpenedAt ?? a.updatedAt)
    )
  }

  return groups
}

export function continueWatching(series: Series[]): Series[] {
  return sortSeriesByRecent(series.filter((item) => seriesStatus(item) === 'watching'))
}

export function sortSeriesByRecent(series: Series[]): Series[] {
  return [...series].sort(
    (a, b) => (b.lastOpenedAt ?? b.updatedAt) - (a.lastOpenedAt ?? a.updatedAt)
  )
}

export function sortSeries(series: Series[], sort: SeriesSort): Series[] {
  const ordered = sortSeriesByRecent(series)

  switch (sort) {
    case 'created':
      return ordered.sort((a, b) => b.createdAt - a.createdAt)
    case 'title':
      return ordered.sort((a, b) =>
        a.title.localeCompare(b.title, 'es', { sensitivity: 'base', numeric: true })
      )
    case 'progress':
      return ordered.sort((a, b) => progressPercent(b) - progressPercent(a))
    case 'favorites':
      return ordered.sort((a, b) => Number(b.favorite) - Number(a.favorite))
    default:
      return ordered
  }
}
