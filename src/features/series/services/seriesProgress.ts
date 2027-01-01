import { statusOrder } from '@/features/series/services/status'
import { t } from '@/i18n'

import type {
  Filter,
  SeriesOriginCountry,
  Series,
  SeriesSort,
  SeriesStatus,
  SeriesSuggestion
} from '@/features/series/types'
import type { AdvancedSearchFilters } from '@/features/library/types'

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
            : filter === 'untagged'
              ? (item.tagIds ?? []).length === 0
              : seriesStatus(item) === filter

    return matchesQuery && matchesFilter
  })
}

function seriesYear(series: Series): number | undefined {
  const dates = series.parts
    .map((part) => part.publishedAt)
    .filter((value): value is string => Boolean(value))
    .map((value) => Number(new Date(value).getFullYear()))
    .filter(Number.isFinite)
  return dates.length > 0 ? Math.min(...dates) : undefined
}

function seriesDuration(series: Series): number {
  return series.parts.reduce((total, part) => total + (part.durationSeconds ?? 0), 0)
}

export function filterSeriesAdvanced(
  series: Series[],
  query: string,
  filter: Filter,
  advanced: AdvancedSearchFilters
): Series[] {
  const channel = advanced.channel.trim().toLowerCase()
  const yearFrom = Number(advanced.yearFrom)
  const yearTo = Number(advanced.yearTo)
  const minDuration = Number(advanced.minDuration)
  const maxDuration = Number(advanced.maxDuration)
  const rating = Number(advanced.rating)

  return filterSeries(series, query, filter).filter((item) => {
    const year = seriesYear(item)
    const duration = seriesDuration(item)
    const country: SeriesOriginCountry | undefined = item.originCountry

    return (
      (!channel || item.channelTitle.toLowerCase().includes(channel)) &&
      (advanced.country === 'all' || country === advanced.country) &&
      (!yearFrom || (year !== undefined && year >= yearFrom)) &&
      (!yearTo || (year !== undefined && year <= yearTo)) &&
      (!minDuration || duration >= minDuration) &&
      (!maxDuration || duration <= maxDuration) &&
      (!rating || item.rating === rating)
    )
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
      (a, b) =>
        (b.lastWatchedAt ?? b.lastOpenedAt ?? b.updatedAt) -
        (a.lastWatchedAt ?? a.lastOpenedAt ?? a.updatedAt)
    )
  }

  return groups
}

export function continueWatching(series: Series[]): Series[] {
  return sortSeriesByRecent(series.filter((item) => seriesStatus(item) === 'watching'))
}

export function sortSeriesByRecent(series: Series[]): Series[] {
  return [...series].sort(
    (a, b) =>
      (b.lastWatchedAt ?? b.lastOpenedAt ?? b.updatedAt) -
      (a.lastWatchedAt ?? a.lastOpenedAt ?? a.updatedAt)
  )
}

export function sortSeries(series: Series[], sort: SeriesSort): Series[] {
  const ordered = sortSeriesByRecent(series)

  switch (sort) {
    case 'created':
      return ordered.sort((a, b) => b.createdAt - a.createdAt)
    case 'title':
      return ordered.sort((a, b) =>
        a.title.localeCompare(b.title, t('app.locale'), { sensitivity: 'base', numeric: true })
      )
    case 'progress':
      return ordered.sort((a, b) => progressPercent(b) - progressPercent(a))
    case 'favorites':
      return ordered.sort((a, b) => Number(b.favorite) - Number(a.favorite))
    default:
      return ordered
  }
}

export function suggestPendingSeries(series: Series[], limit = 6): SeriesSuggestion[] {
  const weights = new Map<string, number>()

  for (const item of series) {
    if (seriesStatus(item) !== 'completed') continue
    for (const tagId of item.tagIds ?? []) {
      weights.set(tagId, (weights.get(tagId) ?? 0) + 1)
    }
  }

  if (weights.size === 0) return []

  const suggestions: SeriesSuggestion[] = []

  for (const item of series) {
    if (seriesStatus(item) !== 'planned') continue
    const tagIds = item.tagIds ?? []
    if (tagIds.length === 0) continue

    const reasonTagIds = tagIds
      .filter((tagId) => (weights.get(tagId) ?? 0) > 0)
      .sort((a, b) => (weights.get(b) ?? 0) - (weights.get(a) ?? 0))

    if (reasonTagIds.length === 0) continue

    const rawScore = reasonTagIds.reduce((sum, tagId) => sum + (weights.get(tagId) ?? 0), 0)
    const score = rawScore / Math.sqrt(tagIds.length)

    suggestions.push({ series: item, score, reasonTagIds })
  }

  return suggestions
    .sort(
      (a, b) =>
        Number(b.series.parts.length > 1) - Number(a.series.parts.length > 1) ||
        b.score - a.score ||
        b.series.parts.length - a.series.parts.length ||
        b.series.updatedAt - a.series.updatedAt
    )
    .slice(0, limit)
}
