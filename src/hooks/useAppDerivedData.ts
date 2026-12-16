import { useMemo } from 'react'
import { filterSeries, watchedCount } from '@/features/series/services/series'
import { recommendSimilarSeries } from '@/features/series/services/seriesRecommendations'
import type { Filter, Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { PlayerState, Tab } from '@/types/app'

interface UseAppDerivedDataOptions {
  series: Series[]
  tags: Tag[]
  tab: Tab
  query: string
  filter: Filter
  tagFilter: string
  selectedSeriesId: string | null
  player: PlayerState | null
  addTargetId: string | null
  addOpen: boolean
  reviewQueue: string[]
}

export function useAppDerivedData({
  series,
  tags,
  tab,
  query,
  filter,
  tagFilter,
  selectedSeriesId,
  player,
  addTargetId,
  addOpen,
  reviewQueue
}: UseAppDerivedDataOptions) {
  const filtered = useMemo(
    () => filterSeries(series, query, filter),
    [series, query, filter]
  )
  const activeTagFilter =
    tagFilter !== 'all' && tags.some((tag) => tag.id === tagFilter) ? tagFilter : 'all'
  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const item of series) {
      for (const id of item.tagIds ?? []) counts[id] = (counts[id] ?? 0) + 1
    }
    return counts
  }, [series])
  const selectedSeries = selectedSeriesId
    ? (series.find((item) => item.id === selectedSeriesId) ?? null)
    : null
  const playerSeries = player
    ? (series.find((item) => item.id === player.seriesId) ?? null)
    : null
  const addTarget = addTargetId
    ? (series.find((item) => item.id === addTargetId) ?? null)
    : null
  const watchedParts = useMemo(
    () => series.reduce((total, item) => total + watchedCount(item), 0),
    [series]
  )
  const favoriteCount = useMemo(() => series.filter((item) => item.favorite).length, [series])
  const similarSeries = useMemo(
    () => (selectedSeries ? recommendSimilarSeries(series, selectedSeries) : []),
    [series, selectedSeries]
  )
  const showFloatingActions =
    (reviewQueue.length > 0 || (tab === 'list' && series.length > 0)) &&
    !selectedSeries &&
    !player &&
    !addOpen

  return {
    filtered,
    activeTagFilter,
    tagCounts,
    selectedSeries,
    playerSeries,
    addTarget,
    watchedParts,
    favoriteCount,
    similarSeries,
    showFloatingActions
  }
}
