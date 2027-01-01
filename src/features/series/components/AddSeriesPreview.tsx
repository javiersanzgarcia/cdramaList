import { AddSeriesSuggestion } from '@/features/series/components/AddSeriesSuggestion'
import { SeriesDraftPartsReview } from '@/features/series/components/SeriesDraftPartsReview'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { ChapterCandidate } from '@/features/discovery/types'
import type { CandidateMessage, Series, SeriesDraft } from '@/features/series/types'

interface AddSeriesPreviewProps {
  draft: SeriesDraft
  isAddMode: boolean
  sourceLabel: string
  targetSeries?: Series
  suggestedSeries: Series | null
  title: string
  onTitleChange: (value: string) => void
  selected: Set<string>
  allSelected: boolean
  existingVideoIds: Set<string>
  candidates: ChapterCandidate[]
  candidateNumbers: Record<string, string>
  candidateFinal: Record<string, boolean>
  candidateMessage: CandidateMessage | null
  onToggleAll: () => void
  onTogglePart: (videoId: string) => void
  onCandidateNumberChange: (videoId: string, value: string) => void
  onToggleCandidateFinal: (videoId: string) => void
  onAddCandidate: (candidate: ChapterCandidate) => void
  onDiscardCandidate: (videoId: string) => void
  onAttachSuggested: () => void
  onCreateNewFromSuggestion: () => void
  onBack: () => void
  onSave: () => void
}

export const AddSeriesPreview: React.FC<AddSeriesPreviewProps> = ({
  draft,
  isAddMode,
  sourceLabel,
  targetSeries,
  suggestedSeries,
  title,
  onTitleChange,
  selected,
  allSelected,
  existingVideoIds,
  candidates,
  candidateNumbers,
  candidateFinal,
  candidateMessage,
  onToggleAll,
  onTogglePart,
  onCandidateNumberChange,
  onToggleCandidateFinal,
  onAddCandidate,
  onDiscardCandidate,
  onAttachSuggested,
  onCreateNewFromSuggestion,
  onBack,
  onSave
}) => {
  return (
    <div className="pb-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-soft">
          {sourceLabel}
        </span>
        {isAddMode && (
          <span className="rounded-full bg-success-strong/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-success-soft">
            {t('series.add_preview.existing_series_badge')}
          </span>
        )}
      </div>

      <AddSeriesSuggestion
        suggestedSeries={suggestedSeries}
        isAddMode={isAddMode}
        targetSeries={targetSeries}
        onAttach={onAttachSuggested}
        onCreateNew={onCreateNewFromSuggestion}
      />

      {!isAddMode && (
        <>
          <label
            htmlFor="series-title"
            className="mt-4 block text-xs font-medium text-ink-muted"
          >
            {t('series.add_preview.title_label')}
          </label>
          <input
            id="series-title"
            name="series-title"
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            autoComplete="off"
            className="mt-1.5 w-full rounded-2xl border border-line bg-canvas/70 px-3.5 py-3 text-sm font-medium text-ink outline-none transition focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-subtle">
            {t('series.add_preview.title_help')}
          </p>
        </>
      )}

      <div className="mt-3 flex items-center gap-2 text-xs text-ink-subtle">
        <Icon.Youtube className="size-4 shrink-0" />
        <span className="truncate">{draft.channelTitle}</span>
        {draft.channelUrl && (
          <a
            href={draft.channelUrl}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex shrink-0 items-center gap-1 font-medium text-ink-muted transition hover:text-ink-bright"
          >
            {t('series.add_preview.view_channel')}
            <Icon.ExternalLink className="size-3.5" />
          </a>
        )}
      </div>

      {draft.warnings.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {draft.warnings.map((warning) => (
            <li
              key={warning}
              className="flex gap-2 rounded-xl bg-warning/5 px-2.5 py-2 text-[11px] leading-relaxed text-warning-softer/80"
            >
              <Icon.Info className="mt-0.5 size-3.5 shrink-0" />
              {warning}
            </li>
          ))}
        </ul>
      )}

      <SeriesDraftPartsReview
        parts={draft.parts}
        selected={selected}
        allSelected={allSelected}
        existingVideoIds={existingVideoIds}
        candidates={candidates}
        candidateNumbers={candidateNumbers}
        candidateFinal={candidateFinal}
        candidateMessage={candidateMessage}
        onToggleAll={onToggleAll}
        onTogglePart={onTogglePart}
        onCandidateNumberChange={onCandidateNumberChange}
        onToggleCandidateFinal={onToggleCandidateFinal}
        onAddCandidate={onAddCandidate}
        onDiscardCandidate={onDiscardCandidate}
      />

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onBack}
          className="rounded-2xl border border-line px-4 py-3 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99]"
        >
          {t('series.add_error.back')}
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={selected.size === 0 || Boolean(suggestedSeries)}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-ink-bright shadow-lg shadow-brand/25 transition hover:bg-brand-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon.Check className="size-4" />
          {suggestedSeries
            ? t('series.add_preview.save_choose_option')
            : isAddMode
              ? `Añadir ${selected.size} ${selected.size === 1 ? 'parte' : 'partes'}`
              : t('series.add_preview.save_series')}
        </button>
      </div>
    </div>
  )
}
