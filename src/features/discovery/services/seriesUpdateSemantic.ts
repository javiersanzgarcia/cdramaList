import type { RankedCandidate, VideoMeta } from '@/features/discovery/types'
import type {
  Part,
  Series,
  SeriesOriginCountry,
  SemanticFingerprint
} from '@/features/series/types'
import {
  analyzeSemanticEntries,
  semanticSimilarity
} from '@/features/discovery/services/semanticAi'
import {
  readCachedAiOrigin,
  writeCachedAiOrigin
} from '@/features/discovery/services/originAiCache'
import { shouldRedetectOriginCountry } from '@/features/series/services/origin'
import { t } from '@/i18n'
import {
  MAX_FINGERPRINT_CANDIDATES,
  MAX_SEMANTIC_CANDIDATES,
  SEMANTIC_MAX_TEXT_LENGTH,
  SERIES_UPDATE_FINGERPRINT_TITLE_PARTS,
  SERIES_UPDATE_MAX_ERROR_LENGTH,
  SERIES_UPDATE_SEMANTIC_MIN_SCORE,
  SERIES_UPDATE_SEMANTIC_MIN_SIMILARITY,
  SERIES_UPDATE_SEMANTIC_SCORE_WEIGHT
} from '@/features/discovery/services/constants'

interface AnalyzeSeriesUpdateSemanticOptions {
  series: Series
  semanticEndpoint?: string
  ranked: RankedCandidate[]
  semanticPool: RankedCandidate[]
  recentPool: RankedCandidate[]
  referenceVideos: Map<string, VideoMeta>
  manualAliases: string[]
  channelTitle: string
  parts: Part[]
}

interface SeriesUpdateSemanticResult {
  ranked: RankedCandidate[]
  semanticFingerprint?: SemanticFingerprint
  aiOriginCountry?: SeriesOriginCountry
  warnings: string[]
}

function compactText(value: string | undefined, maxLength: number): string | undefined {
  if (!value) return undefined
  const clean = value.replace(/\s+/g, ' ').trim()
  return clean ? clean.slice(0, maxLength) : undefined
}

export async function analyzeSeriesUpdateSemantic({
  series,
  semanticEndpoint,
  ranked,
  semanticPool,
  recentPool,
  referenceVideos,
  manualAliases,
  channelTitle,
  parts
}: AnalyzeSeriesUpdateSemanticOptions): Promise<SeriesUpdateSemanticResult> {
  const warnings: string[] = []
  let semanticFingerprint = series.semanticFingerprint
  let aiOriginCountry: SeriesOriginCountry | undefined

  if (!semanticEndpoint) {
    return { ranked, semanticFingerprint, aiOriginCountry, warnings }
  }

  const needsOrigin = shouldRedetectOriginCountry(
    series.originCountry,
    series.originCountryManual
  )
  const lexicalCandidates = [...ranked]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_SEMANTIC_CANDIDATES)
  const prioritizedCandidates = [
    ...semanticPool.sort((a, b) => b.score - a.score).slice(0, MAX_SEMANTIC_CANDIDATES),
    ...recentPool,
    ...lexicalCandidates
  ]
  const maxFingerprintCandidates = MAX_FINGERPRINT_CANDIDATES - (semanticFingerprint ? 0 : 1)
  const candidatesForFingerprint = prioritizedCandidates
    .filter(
      (candidate, index, candidates) =>
        candidates.findIndex((other) => other.video.videoId === candidate.video.videoId) ===
        index
    )
    .slice(0, maxFingerprintCandidates)
  const referenceSample = [...referenceVideos.values()].slice(0, 3)
  const seriesAiText = [
    compactText(series.title, 160),
    channelTitle ? `Canal: ${compactText(channelTitle, 80)}` : undefined,
    ...manualAliases.slice(0, 3).map((alias) => compactText(alias, 80)),
    ...referenceSample.flatMap((video) =>
      (video.tags ?? []).slice(0, 15).map((tag) => compactText(tag, 40))
    ),
    ...referenceSample.flatMap((video) =>
      video.originalTitle ? [compactText(video.originalTitle, 80)] : []
    ),
    ...parts
      .slice(0, SERIES_UPDATE_FINGERPRINT_TITLE_PARTS)
      .map((part) => compactText(part.title, 100)),
    ...referenceSample.map((video) => compactText(video.description, 160))
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, SEMANTIC_MAX_TEXT_LENGTH)

  const needsFingerprint = !semanticFingerprint
  if (needsOrigin && !series.originCountryManual) {
    aiOriginCountry = readCachedAiOrigin(seriesAiText)
  }
  const wantsAiOrigin =
    needsOrigin && !series.originCountryManual && aiOriginCountry === undefined
  const entries = [
    ...(needsFingerprint || wantsAiOrigin
      ? [
          {
            id: 'series',
            text: seriesAiText,
            ...(needsFingerprint ? {} : { originOnly: true })
          }
        ]
      : []),
    ...(needsFingerprint
      ? candidatesForFingerprint.map((candidate) => ({
          id: candidate.video.videoId,
          text: [
            candidate.video.title,
            candidate.video.originalTitle,
            candidate.descriptionTitle
          ]
            .filter(Boolean)
            .join('\n')
        }))
      : [])
  ]

  if (entries.length === 0) {
    return { ranked, semanticFingerprint, aiOriginCountry, warnings }
  }

  try {
    const analyses = await analyzeSemanticEntries(semanticEndpoint, entries)
    const seriesAnalysis = analyses.get('series')
    if (!semanticFingerprint) semanticFingerprint = seriesAnalysis?.fingerprint
    if (wantsAiOrigin && seriesAnalysis?.originCountry !== undefined) {
      aiOriginCountry = seriesAnalysis.originCountry
      writeCachedAiOrigin(seriesAiText, aiOriginCountry)
    }

    if (semanticFingerprint) {
      const rankedById = new Map(
        ranked.map((candidate, index) => [candidate.video.videoId, index])
      )
      for (const candidate of candidatesForFingerprint) {
        const similarity = semanticSimilarity(
          semanticFingerprint,
          analyses.get(candidate.video.videoId)?.fingerprint
        )
        if (similarity < SERIES_UPDATE_SEMANTIC_MIN_SIMILARITY) continue

        const existingIndex = rankedById.get(candidate.video.videoId)
        const baseScore =
          existingIndex == null
            ? Math.max(candidate.score, SERIES_UPDATE_SEMANTIC_MIN_SCORE)
            : candidate.score
        const enhanced = {
          ...candidate,
          score: Math.min(
            100,
            baseScore + Math.round(similarity * SERIES_UPDATE_SEMANTIC_SCORE_WEIGHT)
          )
        }
        if (existingIndex == null) {
          rankedById.set(candidate.video.videoId, ranked.length)
          ranked.push(enhanced)
        } else {
          ranked[existingIndex] = enhanced
        }
      }
    }
  } catch (cause) {
    const detail =
      cause instanceof Error
        ? cause.message
        : t('discovery.series_update_semantic.unknown_error')
    const safeDetail = detail.slice(0, SERIES_UPDATE_MAX_ERROR_LENGTH)
    warnings.push(
      `No se pudo analizar la similitud semántica (${safeDetail}); se usarán las coincidencias habituales.`
    )
  }

  return { ranked, semanticFingerprint, aiOriginCountry, warnings }
}
