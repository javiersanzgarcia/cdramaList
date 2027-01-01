import { formatDuration } from '@/utils/format'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { ChapterCandidate } from '@/features/discovery/types'

interface CandidateCardProps {
  candidate: ChapterCandidate
  number: string
  isFinal: boolean
  adding: boolean
  busy: boolean
  onNumberChange: (value: string) => void
  onToggleFinal: () => void
  onAdd: () => void
  onDiscard: () => void
}

export const CandidateCard: React.FC<CandidateCardProps> = ({
  candidate,
  number,
  isFinal,
  adding,
  busy,
  onNumberChange,
  onToggleFinal,
  onAdd,
  onDiscard
}) => {
  const duration = formatDuration(candidate.durationSeconds)

  return (
    <li className="rounded-2xl border border-line bg-canvas/60 p-2">
      <div className="flex gap-2">
        <a
          href={`https://www.youtube.com/watch?v=${candidate.videoId}`}
          target="_blank"
          rel="noreferrer"
          aria-label={t('series.candidate.open_on_youtube_aria', {
            title: candidate.title
          })}
          className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-surface"
        >
          {candidate.thumbnail && (
            <img
              referrerPolicy="no-referrer"
              src={candidate.thumbnail}
              alt=""
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
              className="size-full object-cover"
            />
          )}
          {duration && (
            <span className="absolute bottom-1 right-1 rounded bg-overlay/90 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
              {duration}
            </span>
          )}
          <span className="absolute inset-0 grid place-items-center bg-overlay/25 opacity-0 transition hover:opacity-100">
            <Icon.ExternalLink className="size-4 text-ink-bright" />
          </span>
        </a>

        <div className="min-w-0 flex-1">
          <p className="break-words text-xs leading-snug text-ink-strong">{candidate.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-ink-subtle">
            <span className="min-w-0 truncate">{candidate.channelTitle}</span>
            {duration && (
              <span className="shrink-0 rounded bg-surface-raised px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-ink-strong">
                {duration}
              </span>
            )}
            {candidate.source === 'search' && (
              <span className="shrink-0">{t('series.candidate.source_outside_channel')}</span>
            )}
            {candidate.matchedBy === 'description' && (
              <span className="shrink-0">{t('series.candidate.matched_by_description')}</span>
            )}
          </p>
          {candidate.descriptionTitle && (
            <p className="mt-0.5 break-words text-[10px] leading-snug text-warning-softer/70">
              {t('series.candidate.description_title_label')}{' '}
              <span className="font-medium">{candidate.descriptionTitle}</span>
            </p>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <label className="flex items-center gap-1 text-[10px] font-medium text-ink-subtle">
              {t('series.candidate.number_label')}
              <input
                id={`candidate-number-${candidate.videoId}`}
                name="candidate-number"
                type="number"
                inputMode="numeric"
                min={1}
                value={number}
                onChange={(event) => onNumberChange(event.target.value.replace(/[^\d]/g, ''))}
                aria-label={t('series.candidate.number_aria', { title: candidate.title })}
                className="w-14 rounded-lg border border-line-strong bg-surface px-2 py-1 text-center text-xs font-semibold text-ink outline-none focus:border-brand"
              />
            </label>

            <button
              type="button"
              onClick={onToggleFinal}
              aria-pressed={Boolean(isFinal)}
              className={`rounded-full border px-2 py-1 text-[10px] font-semibold transition active:scale-95 ${
                isFinal
                  ? 'border-warning/40 bg-warning/15 text-warning-softer'
                  : 'border-line-strong text-ink-subtle hover:text-ink-soft'
              }`}
            >
              {t('series.candidate.final')}
            </button>

            <span className="ml-auto rounded-full bg-surface-raised px-1.5 py-0.5 text-[9px] font-semibold text-ink-muted">
              {t('series.candidate.affinity', { score: candidate.score })}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-2 flex gap-1.5">
        <button
          type="button"
          onClick={onAdd}
          disabled={busy}
          className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-[11px] font-semibold text-success-softer transition hover:border-success/50 hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Icon.Check className="size-3.5" />
          {adding ? t('series.candidate.adding') : t('series.candidate.add')}
        </button>

        <button
          type="button"
          onClick={onDiscard}
          disabled={adding}
          className="rounded-xl border border-line-strong px-3 py-2 text-[11px] font-semibold text-ink-muted transition hover:border-line-contrast hover:text-ink-strong active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {t('series.candidate.discard')}
        </button>
      </div>
    </li>
  )
}
