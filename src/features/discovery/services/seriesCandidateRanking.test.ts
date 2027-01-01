import { describe, expect, it } from 'vitest'

import { candidateScore } from '@/features/discovery/services/seriesCandidateRanking'
import { filterCandidatesByChannel } from '@/features/discovery/services/candidates'

import type { CandidateRankingContext, ChapterCandidate } from '@/features/discovery/types'
import type { PartInfo } from '@/features/series/types'

const info: PartInfo = { partNumber: undefined, isFinal: false }
const emptyContext: CandidateRankingContext = {
  knownDurations: [],
  knownPartNumbers: [],
  knownPublishedAt: []
}

function score(context: CandidateRankingContext, partInfo = info): number {
  return candidateScore(partInfo, 0.5, 2, 4, false, 0, context)
}

describe('candidateScore', () => {
  it('añade una bonificación por similitud normalizada del título', () => {
    expect(candidateScore(info, 0.5, 2, 4, false, 0)).toBe(42)
  })

  it('premia una duración cercana a las partes conocidas', () => {
    const base = score(emptyContext)
    const withDuration = score({
      ...emptyContext,
      knownDurations: [100, 110],
      durationSeconds: 105
    })

    expect(withDuration - base).toBe(6)
  })

  it('premia la continuidad de numeración y penaliza números repetidos', () => {
    const next = score(
      { ...emptyContext, knownPartNumbers: [1, 2] },
      { partNumber: 3, isFinal: false }
    )
    const duplicate = score(
      { ...emptyContext, knownPartNumbers: [1, 3] },
      { partNumber: 3, isFinal: false }
    )
    const gap = score(
      { ...emptyContext, knownPartNumbers: [1, 4] },
      { partNumber: 3, isFinal: false }
    )

    expect(next - score(emptyContext, { partNumber: 3, isFinal: false })).toBe(8)
    expect(duplicate - score(emptyContext, { partNumber: 3, isFinal: false })).toBe(-8)
    expect(gap - score(emptyContext, { partNumber: 3, isFinal: false })).toBe(4)
  })

  it('premia los vídeos publicados después de las partes conocidas', () => {
    const base = score(emptyContext)
    const recent = score({
      ...emptyContext,
      knownPublishedAt: ['2026-01-01T00:00:00Z'],
      publishedAt: '2026-02-01T00:00:00Z'
    })

    expect(recent - base).toBe(3)
  })
})

describe('filterCandidatesByChannel', () => {
  const candidate = (channelId: string): ChapterCandidate => ({
    videoId: `abcde${channelId}1`,
    title: `Candidato ${channelId}`,
    channelId,
    channelTitle: `Canal ${channelId}`,
    score: 50,
    matchedBy: 'title',
    source: 'search'
  })

  it('filtra por canal y título de canal', () => {
    expect(
      filterCandidatesByChannel([candidate('a'), candidate('b')], {
        channelId: 'a',
        channelTitle: 'Canal a'
      }).map((entry) => entry.videoId)
    ).toEqual([candidate('a').videoId])
  })
})
