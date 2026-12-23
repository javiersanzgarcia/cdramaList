import type React from 'react'
import { useState } from 'react'
import {
  buildCandidateState,
  filterCandidatesByChannel,
  parseCandidateNumber,
  validateCandidateNumber
} from '@/features/discovery/services/candidates'
import { getYouTubeUsage } from '@/features/discovery/services/youtubeUsage'
import type { ChapterCandidate, SeriesRefreshResult } from '@/features/discovery/types'
import type { CandidateMessage, Series } from '@/features/series/types'
import { CandidateCard } from '@/features/series/components/CandidateCard'
import { CandidateListControls } from '@/features/series/components/CandidateListControls'
import {
  CANDIDATES_PER_PAGE,
  YOUTUBE_DAILY_QUOTA
} from '@/features/discovery/services/constants'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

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
  const [usage, setUsage] = useState(() => getYouTubeUsage())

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
      setUsage(getYouTubeUsage())
    }
  }

  const lastRefreshLabel = series.lastFavoritesRefreshAt
    ? new Date(series.lastFavoritesRefreshAt).toLocaleString('es-ES', {
        dateStyle: 'short',
        timeStyle: 'short'
      })
    : null
  const filteredCandidates = onlyThisChannel
    ? filterCandidatesByChannel(candidates, {
        channelId: series.channelId,
        channelTitle: series.channelTitle
      })
    : candidates
  const visibleCandidates = filteredCandidates.slice(0, visibleCount)
  const lastRequestLabel = usage.lastRequestAt
    ? new Date(usage.lastRequestAt).toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit'
      })
    : null

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => void handleRefresh(false)}
        disabled={refreshing}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm font-semibold text-brand-softer transition hover:border-brand/50 hover:bg-brand/15 hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Icon.RefreshCw
          className={`size-4 ${refreshing && !deepRefresh ? 'animate-spin' : ''}`}
        />
        {refreshing && !deepRefresh
          ? t('series.refresh.searching')
          : t('series.refresh.action')}
      </button>

      <button
        type="button"
        onClick={() => void handleRefresh(true)}
        disabled={refreshing}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line-strong bg-canvas/50 px-4 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-brand/40 hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Icon.Search className={`size-4 ${refreshing && deepRefresh ? 'animate-pulse' : ''}`} />
        {refreshing && deepRefresh
          ? t('series.refresh.deep_searching')
          : t('series.refresh.deep_action')}
      </button>
      <p className="px-1 text-[11px] leading-relaxed text-ink-faint">
        {t('series.refresh.deep_hint')}
      </p>

      {lastRefreshLabel && (
        <p className="px-1 text-[11px] leading-relaxed text-ink-faint">
          {t('series.refresh.last_auto_review', { date: lastRefreshLabel })}
        </p>
      )}

      <p className="px-1 text-[11px] leading-relaxed text-ink-faint">
        {t('discovery.candidates.usage_count', {
          count: usage.count,
          limit: YOUTUBE_DAILY_QUOTA.toLocaleString('es-ES'),
          percent: Math.round((usage.count / YOUTUBE_DAILY_QUOTA) * 100),
          last_request_suffix: lastRequestLabel
            ? t('discovery.candidates.usage_last', { time: lastRequestLabel })
            : ''
        })}
      </p>

      {!semanticConfigured && (
        <p className="text-[11px] leading-relaxed text-ink-subtle">
          {t('series.refresh.semantic_disabled')}
        </p>
      )}

      {refreshMessage && (
        <p
          className={`rounded-2xl border px-3 py-2 text-[11px] leading-relaxed ${
            refreshMessage.kind === 'error'
              ? 'border-brand/20 bg-brand/10 text-brand-softer'
              : refreshMessage.kind === 'ok'
                ? 'border-success/20 bg-success/10 text-success-softer'
                : 'border-line-strong bg-canvas/60 text-ink-soft'
          }`}
        >
          {refreshMessage.text}
        </p>
      )}

      {candidates.length > 0 && (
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
            onToggleOnlyThisChannel={() => setOnlyThisChannel((current) => !current)}
            onLoadMore={() => setVisibleCount((current) => current + CANDIDATES_PER_PAGE)}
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
                  onNumberChange={(value) =>
                    setCandidateNumbers((current) => ({
                      ...current,
                      [candidate.videoId]: value
                    }))
                  }
                  onToggleFinal={() =>
                    setCandidateFinal((current) => ({
                      ...current,
                      [candidate.videoId]: !(current[candidate.videoId] ?? candidate.isFinal)
                    }))
                  }
                  onAdd={() => void handleAddCandidate(candidate)}
                  onDiscard={() => discardCandidate(candidate.videoId)}
                />
              ))}
            </ul>
          )}
        </div>
      )}

      {candidateMessage && (
        <p
          className={`rounded-2xl border px-3 py-2 text-[11px] leading-relaxed ${
            candidateMessage.kind === 'error'
              ? 'border-brand/20 bg-brand/10 text-brand-softer'
              : 'border-success/20 bg-success/10 text-success-softer'
          }`}
        >
          {candidateMessage.text}
        </p>
      )}
    </div>
  )
}
