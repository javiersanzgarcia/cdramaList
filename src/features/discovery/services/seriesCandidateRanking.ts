import { normalizedBaseTitle, tokenCount } from '@/features/series/services/titleMatching'
import { channelUrlFor, youtubeThumbnail } from '@/features/discovery/services/youtubeApi'
import {
  CANDIDATE_SCORE_DURATION_BONUS,
  CANDIDATE_SCORE_DUPLICATE_NUMBER_PENALTY,
  CANDIDATE_SCORE_FINAL,
  CANDIDATE_SCORE_GAP_BONUS,
  CANDIDATE_SCORE_OVERLAP_WEIGHT,
  CANDIDATE_SCORE_PART_NUMBER,
  CANDIDATE_SCORE_RECENT_BONUS,
  CANDIDATE_SCORE_SAME_CHANNEL,
  CANDIDATE_SCORE_SEQUENCE_BONUS,
  CANDIDATE_SCORE_SHARED_WEIGHT,
  CANDIDATE_SCORE_SIMILARITY_BONUS,
  MAX_SEARCH_QUERY_LENGTH,
  MAX_SEARCH_TERMS
} from '@/features/discovery/services/constants'

import type {
  CandidateRankingContext,
  ChapterCandidate,
  VideoMeta
} from '@/features/discovery/types'
import type { Part, PartInfo } from '@/features/series/types'

export function uniqueTitles(values: Array<string | undefined>): string[] {
  const titles: string[] = []
  const seen = new Set<string>()

  for (const value of values) {
    if (!value) continue
    const key = normalizedBaseTitle(value)
    if (!key || seen.has(key)) continue
    seen.add(key)
    titles.push(value)
  }

  return titles
}

export function combineSearchTerms(terms: Array<string | undefined>): string {
  const unique: string[] = []
  const seen = new Set<string>()

  for (const value of terms) {
    if (!value) continue
    const term = value.trim()
    if (!term) continue

    const key = term.toLowerCase()
    if (seen.has(key)) continue

    seen.add(key)
    unique.push(term)
    if (unique.length >= MAX_SEARCH_TERMS) break
  }

  let query = ''
  for (const term of unique) {
    const next = query ? `${query} | ${term}` : term
    if (next.length > MAX_SEARCH_QUERY_LENGTH) continue
    query = next
  }

  return query
}

export function pickDescriptionReference(values: string[]): string | undefined {
  const groups = new Map<string, { title: string; count: number }>()

  for (const value of values) {
    const key = normalizedBaseTitle(value)
    if (!key) continue

    const entry = groups.get(key)
    if (entry) entry.count += 1
    else groups.set(key, { title: value, count: 1 })
  }

  return [...groups.values()].sort(
    (a, b) =>
      b.count - a.count ||
      tokenCount(b.title) - tokenCount(a.title) ||
      b.title.length - a.title.length
  )[0]?.title
}

export function candidateScore(
  info: PartInfo,
  overlap: number,
  shared: number,
  referenceTokenCount: number,
  sameChannel: boolean,
  confidenceBonus: number,
  context?: CandidateRankingContext
): number {
  const sharedRatio = referenceTokenCount > 0 ? shared / referenceTokenCount : 0
  const base =
    Math.min(overlap, 1) * CANDIDATE_SCORE_OVERLAP_WEIGHT +
    Math.min(sharedRatio, 1) * CANDIDATE_SCORE_SHARED_WEIGHT +
    (info.partNumber != null ? CANDIDATE_SCORE_PART_NUMBER : 0) +
    (info.isFinal ? CANDIDATE_SCORE_FINAL : 0) +
    (sameChannel ? CANDIDATE_SCORE_SAME_CHANNEL : 0) +
    confidenceBonus

  let bonus = Math.round(Math.min(overlap, 1) * CANDIDATE_SCORE_SIMILARITY_BONUS)
  if (context) {
    if (context.durationSeconds && context.knownDurations.length > 0) {
      const sorted = [...context.knownDurations].sort((a, b) => a - b)
      const median = sorted[Math.floor(sorted.length / 2)]
      if (median > 0 && Math.abs(context.durationSeconds - median) / median <= 0.25) {
        bonus += CANDIDATE_SCORE_DURATION_BONUS
      }
    }
    if (info.partNumber != null && context.knownPartNumbers.length > 0) {
      const maxNumber = Math.max(...context.knownPartNumbers)
      const minNumber = Math.min(...context.knownPartNumbers)
      if (context.knownPartNumbers.includes(info.partNumber)) {
        bonus -= CANDIDATE_SCORE_DUPLICATE_NUMBER_PENALTY
      } else if (info.partNumber === maxNumber + 1) {
        bonus += CANDIDATE_SCORE_SEQUENCE_BONUS
      } else if (info.partNumber > minNumber && info.partNumber < maxNumber) {
        bonus += CANDIDATE_SCORE_GAP_BONUS
      }
    }
    if (context.publishedAt && context.knownPublishedAt.length > 0) {
      const latest = context.knownPublishedAt.reduce((current, value) =>
        value > current ? value : current
      )
      if (context.publishedAt > latest) bonus += CANDIDATE_SCORE_RECENT_BONUS
    }
  }

  return Math.max(0, Math.round(base + bonus))
}

export function toCandidate(
  video: VideoMeta,
  info: PartInfo,
  source: 'channel' | 'search' | 'playlist' | 'comment',
  score: number,
  descriptionTitle: string | undefined,
  matchedBy: 'title' | 'description'
): ChapterCandidate {
  return {
    videoId: video.videoId,
    title: video.title,
    description: video.description,
    descriptionTitle,
    channelId: video.channelId,
    channelTitle: video.channelTitle,
    channelUrl:
      video.channelUrl ?? (video.channelId ? channelUrlFor(video.channelId) : undefined),
    thumbnail: video.thumbnail ?? youtubeThumbnail(video.videoId),
    durationSeconds: video.durationSeconds,
    publishedAt: video.publishedAt,
    partNumber: info.partNumber,
    totalParts: info.totalParts,
    isFinal: info.isFinal,
    score,
    matchedBy,
    source
  }
}

export function toPart(video: VideoMeta, info: PartInfo): Part {
  return {
    videoId: video.videoId,
    title: video.title,
    description: video.description,
    partNumber: info.partNumber,
    totalParts: info.totalParts,
    isFinal: info.isFinal,
    durationSeconds: video.durationSeconds,
    publishedAt: video.publishedAt,
    thumbnail: video.thumbnail ?? youtubeThumbnail(video.videoId),
    channelId: video.channelId,
    channelTitle: video.channelTitle,
    channelUrl: video.channelUrl,
    addedAt: Date.now()
  }
}
