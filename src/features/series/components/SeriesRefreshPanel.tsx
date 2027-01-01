import { useState } from 'react'

import {
  buildCandidateState,
  parseCandidateNumber,
  validateCandidateNumber
} from '@/features/discovery/services/candidates'
import { SeriesCandidatesPanel } from '@/features/series/components/SeriesCandidatesPanel'
import { SeriesRefreshActions } from '@/features/series/components/SeriesRefreshActions'
import { SeriesRefreshNotice } from '@/features/series/components/SeriesRefreshNotice'
import { CANDIDATES_PER_PAGE } from '@/features/discovery/services/constants'
import { t } from '@/i18n'

import type React from 'react'
import type { ChapterCandidate, SeriesRefreshResult } from '@/features/discovery/types'
import type { CandidateMessage, Series } from '@/features/series/types'

interface SeriesRefreshPanelProps {
  series: Series
  semanticConfigured: boolean
  initialCandidates?: ChapterCandidate[]
  onRefresh: (series: Series, options?: { deep?: boolean }) => Promise<SeriesRefreshResult>
  onAddCandidate: (
    series: Series,
    candidate: ChapterCandidate,
    options: { partNumber?: number; isFinal?: boolean }
  ) => Promise<{ synced: boolean }>
  onDiscardCandidate: (series: Series, videoId: string) => void
  onBusyChange?: (busy: boolean) => void
  onNewsHandled?: (seriesId: string) => void
}

export const SeriesRefreshPanel: React.FC<SeriesRefreshPanelProps> = ({
  series,
  semanticConfigured,
  initialCandidates,
  onRefresh,
  onAddCandidate,
  onDiscardCandidate,
  onBusyChange,
  onNewsHandled
}) => {
  const [refreshing, setRefreshing] = useState(false)
  const [deepRefresh, setDeepRefresh] = useState(false)
  const [refreshMessage, setRefreshMessage] = useState<{
    kind: 'ok' | 'info' | 'error'
    text: string
  } | null>(null)
  const [candidates, setCandidates] = useState<ChapterCandidate[]>(
    () => initialCandidates ?? []
  )
  const [candidateNumbers, setCandidateNumbers] = useState<Record<string, string>>(
    () => buildCandidateState(initialCandidates ?? [], series.parts).numbers
  )
  const [candidateFinal, setCandidateFinal] = useState<Record<string, boolean>>(
    () => buildCandidateState(initialCandidates ?? [], series.parts).finals
  )
  const [addingCandidateId, setAddingCandidateId] = useState<string | null>(null)
  const [candidateMessage, setCandidateMessage] = useState<CandidateMessage | null>(null)
  const [visibleCount, setVisibleCount] = useState(CANDIDATES_PER_PAGE)
  const [onlyThisChannel, setOnlyThisChannel] = useState(false)

  function prepareCandidates(list: ChapterCandidate[], parts: Series['parts']) {
    const { numbers, finals } = buildCandidateState(list, parts)
    setCandidates(list)
    setCandidateNumbers(numbers)
    setCandidateFinal(finals)
    setCandidateMessage(null)
    setVisibleCount(CANDIDATES_PER_PAGE)
  }

  function discardCandidate(videoId: string) {
    onDiscardCandidate(series, videoId)
    const remaining = candidates.filter((candidate) => candidate.videoId !== videoId)
    setCandidates(remaining)
    setCandidateNumbers((current) => {
      const next = { ...current }
      delete next[videoId]
      return next
    })
    setCandidateFinal((current) => {
      const next = { ...current }
      delete next[videoId]
      return next
    })
    if (remaining.length === 0) onNewsHandled?.(series.id)
  }

  async function handleAddCandidate(candidate: ChapterCandidate) {
    if (addingCandidateId) return

    const raw = candidateNumbers[candidate.videoId] ?? ''
    const numberError = validateCandidateNumber(
      raw,
      series.parts,
      candidateNumbers,
      candidate.videoId
    )

    if (numberError) {
      setCandidateMessage({ kind: 'error', text: numberError })
      return
    }

    const partNumber = parseCandidateNumber(raw)
    setAddingCandidateId(candidate.videoId)
    setCandidateMessage(null)
    setRefreshMessage(null)

    try {
      const result = await onAddCandidate(series, candidate, {
        partNumber,
        isFinal: candidateFinal[candidate.videoId] ?? candidate.isFinal
      })

      discardCandidate(candidate.videoId)
      setCandidateMessage({
        kind: 'ok',
        text: result.synced
          ? t('series.refresh.candidate_added_synced')
          : t('series.refresh.candidate_added_pending_sync')
      })
    } catch (caught) {
      setCandidateMessage({
        kind: 'error',
        text:
          caught instanceof Error
            ? caught.message
            : t('series.refresh.candidate_add_error_fallback')
      })
    } finally {
      setAddingCandidateId(null)
    }
  }

  async function handleRefresh(deep = false) {
    if (refreshing) return

    setDeepRefresh(deep)
    setRefreshing(true)
    onBusyChange?.(true)
    setRefreshMessage(null)
    setCandidateMessage(null)

    try {
      const result = await onRefresh(series, { deep })
      prepareCandidates(result.candidates, result.parts)
      const warningText = result.warnings.length > 0 ? ` ${result.warnings.join(' ')}` : ''

      if (result.candidates.length === 0) onNewsHandled?.(series.id)

      if (result.added === 0 && result.candidates.length === 0) {
        setRefreshMessage({
          kind: 'info',
          text: t('series.refresh.no_news', { warnings: warningText })
        })
        return
      }

      if (result.added === 0) {
        setRefreshMessage({
          kind: 'info',
          text: t('series.refresh.candidates_only', {
            count: result.candidates.length,
            warnings: warningText
          })
        })
        return
      }

      const noun = t('series.refresh.added', { count: result.added })
      const verb = t('series.refresh.added_verb', { count: result.added })
      const extra =
        result.candidates.length > 0
          ? ` ${t('series.refresh.added_extra_candidates', { count: result.candidates.length })}`
          : ''

      setRefreshMessage({
        kind: 'ok',
        text: t(
          result.synced ? 'series.refresh.added_synced' : 'series.refresh.added_pending_sync',
          {
            noun,
            verb,
            extra,
            warnings: warningText
          }
        )
      })
    } catch (caught) {
      setRefreshMessage({
        kind: 'error',
        text: caught instanceof Error ? caught.message : t('series.refresh.error_fallback')
      })
    } finally {
      setRefreshing(false)
      onBusyChange?.(false)
    }
  }

  const lastRefreshLabel = series.lastFavoritesRefreshAt
    ? new Date(series.lastFavoritesRefreshAt).toLocaleString('es-ES', {
        dateStyle: 'short',
        timeStyle: 'short'
      })
    : null

  return (
    <div className="space-y-2">
      <SeriesRefreshActions
        refreshing={refreshing}
        deepRefresh={deepRefresh}
        lastRefreshLabel={lastRefreshLabel}
        semanticConfigured={semanticConfigured}
        onRefresh={(deep) => void handleRefresh(deep)}
      />

      {refreshMessage && <SeriesRefreshNotice kind={refreshMessage.kind} text={refreshMessage.text} />}

      {candidates.length > 0 && (
        <SeriesCandidatesPanel
          series={series}
          candidates={candidates}
          candidateNumbers={candidateNumbers}
          candidateFinal={candidateFinal}
          addingCandidateId={addingCandidateId}
          visibleCount={visibleCount}
          onlyThisChannel={onlyThisChannel}
          onToggleOnlyThisChannel={() => setOnlyThisChannel((current) => !current)}
          onLoadMore={() => setVisibleCount((current) => current + CANDIDATES_PER_PAGE)}
          onNumberChange={(videoId, value) =>
            setCandidateNumbers((current) => ({
              ...current,
              [videoId]: value
            }))
          }
          onToggleFinal={(videoId, fallbackFinal) =>
            setCandidateFinal((current) => ({
              ...current,
              [videoId]: !(current[videoId] ?? fallbackFinal)
            }))
          }
          onAdd={(candidate) => void handleAddCandidate(candidate)}
          onDiscard={discardCandidate}
        />
      )}

      {candidateMessage && (
        <SeriesRefreshNotice kind={candidateMessage.kind} text={candidateMessage.text} />
      )}
    </div>
  )
}
