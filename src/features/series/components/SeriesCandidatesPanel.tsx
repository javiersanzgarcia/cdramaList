import { filterCandidatesByChannel } from '@/features/discovery/services/candidates'
import { CandidateCard } from '@/features/series/components/CandidateCard'
import { CandidateListControls } from '@/features/series/components/CandidateListControls'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { ChapterCandidate } from '@/features/discovery/types'
import type { Series } from '@/features/series/types'

interface SeriesCandidatesPanelProps {
  series: Series
  candidates: ChapterCandidate[]
  candidateNumbers: Record<string, string>
  candidateFinal: Record<string, boolean>
  addingCandidateId: string | null
  visibleCount: number
  onlyThisChannel: boolean
  onToggleOnlyThisChannel: () => void
  onLoadMore: () => void
  onNumberChange: (videoId: string, value: string) => void
  onToggleFinal: (videoId: string, fallbackFinal: boolean | undefined) => void
  onAdd: (candidate: ChapterCandidate) => void
  onDiscard: (videoId: string) => void
}

export const SeriesCandidatesPanel: React.FC<SeriesCandidatesPanelProps> = ({
  series,
  candidates,
  candidateNumbers,
  candidateFinal,
  addingCandidateId,
  visibleCount,
  onlyThisChannel,
  onToggleOnlyThisChannel,
  onLoadMore,
  onNumberChange,
  onToggleFinal,
  onAdd,
  onDiscard
}) => {
  const filteredCandidates = onlyThisChannel
    ? filterCandidatesByChannel(candidates, {
        channelId: series.channelId,
        channelTitle: series.channelTitle
      })
    : candidates
  const visibleCandidates = filteredCandidates.slice(0, visibleCount)

  return (
    <div className="rounded-2xl border border-warning/20 bg-warning/5 p-3">
      <div className="flex items-start gap-2">
        <Icon.Sparkles className="mt-0.5 size-4 shrink-0 text-warning-soft" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-warning-softest">
            {t('series.refresh.candidates_title', { count: filteredCandidates.length })}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-warning-softer/70">
            {t('series.refresh.candidates_help')}
          </p>
        </div>
      </div>

      <CandidateListControls
        total={filteredCandidates.length}
        visibleCount={visibleCount}
        onlyThisChannel={onlyThisChannel}
        onToggleOnlyThisChannel={onToggleOnlyThisChannel}
        onLoadMore={onLoadMore}
      />

      {filteredCandidates.length === 0 ? (
        <p className="mt-2 text-[11px] text-warning-softer">
          {t('discovery.candidates.filter_empty')}
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {visibleCandidates.map((candidate) => (
            <CandidateCard
              key={candidate.videoId}
              candidate={candidate}
              number={candidateNumbers[candidate.videoId] ?? ''}
              isFinal={Boolean(candidateFinal[candidate.videoId] ?? candidate.isFinal)}
              adding={addingCandidateId === candidate.videoId}
              busy={addingCandidateId !== null}
              onNumberChange={(value) => onNumberChange(candidate.videoId, value)}
              onToggleFinal={() => onToggleFinal(candidate.videoId, candidate.isFinal)}
              onAdd={() => onAdd(candidate)}
              onDiscard={() => onDiscard(candidate.videoId)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
