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
      item.parts
        .filter((part) => part.publishedAt)
        .map((part) => ({
          series: item,
          part,
          publishedAt: new Date(part.publishedAt as string).getTime()
        }))
        .filter(
          (episode) => Number.isFinite(episode.publishedAt) && episode.publishedAt >= now
        )
    )
    .sort((a, b) => a.publishedAt - b.publishedAt)
    .slice(0, limit)
}
