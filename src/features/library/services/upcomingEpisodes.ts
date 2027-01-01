import type { Part, Series } from '@/features/series/types'

export interface UpcomingEpisode {
  series: Series
  part: Part
  publishedAt: number
}

export function upcomingEpisodes(
  series: Series[],
  now = Date.now(),
  limit = 12
): UpcomingEpisode[] {
  return series
    .filter((item) => !item.deletedAt)
    .flatMap((item) =>
      item.parts.flatMap((part) => {
        if (!part.publishedAt) return []
        const publishedAt = new Date(part.publishedAt).getTime()
        if (!Number.isFinite(publishedAt) || publishedAt < now) return []
        return [{ series: item, part, publishedAt }]
      })
    )
    .sort((a, b) => a.publishedAt - b.publishedAt)
    .slice(0, limit)
}
