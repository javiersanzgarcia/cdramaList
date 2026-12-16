import type { Series } from '@/features/series/types'
import { semanticSimilarity } from '@/features/discovery/services/semanticAi'
import { titleSimilarity } from '@/features/series/services/titleMatching'

function tagSimilarity(first: Series, second: Series): number {
  const left = new Set(first.tagIds ?? [])
  const right = new Set(second.tagIds ?? [])
  if (left.size === 0 || right.size === 0) return 0
  const shared = [...left].filter((tagId) => right.has(tagId)).length
  return shared / new Set([...left, ...right]).size
}

export function recommendSimilarSeries(
  series: Series[],
  target: Series,
  limit = 4
): Series[] {
  return series
    .filter((item) => !item.deletedAt && item.id !== target.id)
    .map((item) => {
      const semantic = semanticSimilarity(target.semanticFingerprint, item.semanticFingerprint)
      const tags = tagSimilarity(target, item)
      const sameCountry =
        target.originCountry &&
        target.originCountry !== 'unknown' &&
        target.originCountry === item.originCountry
          ? 1
          : 0
      const title = titleSimilarity(target.title, item.title)
      const score = semantic * 0.55 + tags * 0.25 + sameCountry * 0.1 + title * 0.1
      return { item, score }
    })
    .filter(({ score }) => score >= 0.25)
    .sort((a, b) => b.score - a.score || b.item.updatedAt - a.item.updatedAt)
    .slice(0, limit)
    .map(({ item }) => item)
}
