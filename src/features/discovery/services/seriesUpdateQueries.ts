import { buildGlobalSearchQuery } from '@/features/series/services/titleMatching'
import { expandQueryWithSynonyms } from '@/features/discovery/services/synonyms'
import {
  combineSearchTerms,
  uniqueTitles
} from '@/features/discovery/services/seriesCandidateRanking'
import { MAX_GLOBAL_SEARCHES } from '@/features/discovery/services/constants'

interface SeriesSearchQueryInput {
  title: string
  manualAliases?: string[]
  descriptionTitles?: string[]
  descriptionReference?: string
  originalTitles?: Array<string | undefined>
  partTitles?: string[]
  synonyms?: Map<string, string[]>
  maxSearches?: number
  nextPartNumbers?: number[]
}

export function pickSearchQueries(
  values: Iterable<string | undefined>,
  maxSearches: number = MAX_GLOBAL_SEARCHES
): string[] {
  const limit =
    Number.isFinite(maxSearches) && maxSearches > 0
      ? Math.max(1, Math.floor(maxSearches))
      : MAX_GLOBAL_SEARCHES
  const queries: string[] = []
  const seen = new Set<string>()

  for (const value of values) {
    const query = value?.trim()
    if (!query) continue
    const key = query.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    queries.push(query)
    if (queries.length >= limit) break
  }

  return queries
}

export function buildSeriesUpdateQueries(input: SeriesSearchQueryInput): string[] {
  const synonyms = input.synonyms ?? new Map<string, string[]>()
  const baseQuery = buildGlobalSearchQuery(input.title)
  const identityQuery = combineSearchTerms([
    baseQuery,
    ...expandQueryWithSynonyms(baseQuery, synonyms).split('|')
  ])
  const originalQueries = uniqueTitles(input.originalTitles ?? []).map((title) =>
    buildGlobalSearchQuery(title)
  )
  const descriptionQueries = (input.descriptionTitles ?? []).map((title) =>
    buildGlobalSearchQuery(title)
  )
  const continuationBase = buildGlobalSearchQuery(input.descriptionReference || input.title)
  const continuationQueries = (input.nextPartNumbers ?? [])
    .filter((value) => Number.isFinite(value) && value > 0)
    .map((number) => (continuationBase ? `${continuationBase} ${number}` : ''))
  const referenceQueries = [
    ...continuationQueries,
    ...originalQueries.slice(0, 1),
    ...(input.manualAliases ?? []).map((alias) => buildGlobalSearchQuery(alias)),
    ...descriptionQueries,
    input.descriptionReference
      ? buildGlobalSearchQuery(input.descriptionReference)
      : undefined,
    ...originalQueries.slice(1),
    ...(input.partTitles ?? []).map((title) => buildGlobalSearchQuery(title))
  ]

  return pickSearchQueries([identityQuery, ...referenceQueries], input.maxSearches)
}
