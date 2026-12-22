import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import type { ChapterCandidate, SeriesRefreshResult } from '@/features/discovery/types'
import {
  collectSeriesChannels,
  isSeriesComplete,
  progressPercent,
  seriesStatus,
  watchedCount
} from '@/features/series/services/series'
import type { Series, SeriesOriginCountry, SeriesStatus } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import { formatDate, formatDuration } from '@/utils/format'
import { useSheet } from '@/hooks/useSheet'
import { SeriesAliasesEditor } from '@/features/series/components/SeriesAliasesEditor'
import { SeriesCover } from '@/features/series/components/SeriesCover'
import { SeriesFooterActions } from '@/features/series/components/SeriesFooterActions'
import { SeriesMeta } from '@/features/series/components/SeriesMeta'
import { SeriesPersonalNote } from '@/features/series/components/SeriesPersonalNote'
import { SeriesPartsList } from '@/features/series/components/SeriesPartsList'
import { SeriesPlaybackBar } from '@/features/series/components/SeriesPlaybackBar'
import { SeriesRefreshPanel } from '@/features/series/components/SeriesRefreshPanel'
import { SeriesReviewNotice } from '@/features/series/components/SeriesReviewNotice'
import { SeriesSheetHeader } from '@/features/series/components/SeriesSheetHeader'
import { SeriesStats } from '@/features/series/components/SeriesStats'
import { SeriesTitleEditor } from '@/features/series/components/SeriesTitleEditor'
import { SimilarSeriesSection } from '@/features/series/components/SimilarSeriesSection'
import { UI_LABELS } from '@/utils/constants'
import { APP_CONFIGURATION } from '@/config/appConfiguration'
import { shareSeries } from '@/features/series/services/shareSeries'
import { t } from '@/i18n'

interface SeriesSheetUiProps {
  refreshing: boolean
  onBusyChange: (busy: boolean) => void
  onClose: () => void
}

interface SeriesSheetActionsProps {
  onPlay: (series: Series, index: number) => void
  onToggleFavorite: (id: string) => void
  onToggleSuperFavorite: (id: string) => void
  onSetThumbnail: (id: string, thumbnail: string) => void
  onSetStatus: (id: string, status: SeriesStatus) => void
  onSetWatched: (seriesId: string, videoId: string, watched: boolean) => void
  onMovePart: (seriesId: string, fromIndex: number, toIndex: number) => void
  onReorderPartsBulk: (seriesId: string, orderedIds: string[]) => void
  onRemovePart: (seriesId: string, videoId: string) => void
  onRemoveUnavailableParts: (seriesId: string) => void
  onCheckAvailability: (
    series: Series
  ) => Promise<{ checked: number; removed: number; deleted: boolean }>
  onAddParts: (series: Series) => void
  onRefresh: (
    series: Series,
    options?: { deep?: boolean }
  ) => Promise<SeriesRefreshResult>
  onAddCandidate: (
    series: Series,
    candidate: ChapterCandidate,
    options: { partNumber?: number; isFinal?: boolean }
  ) => Promise<{ synced: boolean }>
  onDiscardCandidate: (series: Series, videoId: string) => void
  onUpdateAliases: (seriesId: string, aliases: string[]) => void
  onUpdateOriginCountry: (seriesId: string, originCountry: SeriesOriginCountry) => void
  onUpdateTitle: (seriesId: string, title: string) => void
  onUpdateNote: (seriesId: string, note: string) => void
  onUpdateRating: (seriesId: string, rating: number | undefined) => void
  onToggleTag: (seriesId: string, tagId: string) => void
  onCreateTag: (name: string) => string | null
  onFillDurations: (series: Series) => Promise<void>
  onDelete: (id: string) => void
  onOpenSeries: (series: Series) => void
}

interface SeriesSheetReviewProps {
  reviewRemaining: number
  onReviewNext: () => void
  initialCandidates: ChapterCandidate[]
  onNewsHandled: (seriesId: string) => void
}

interface SeriesSheetProps {
  series: Series
  tags: Tag[]
  similarSeries: Series[]
  ui: SeriesSheetUiProps
  actions: SeriesSheetActionsProps
  review: SeriesSheetReviewProps
}

export const SeriesSheet: React.FC<SeriesSheetProps> = ({
  series,
  tags,
  similarSeries,
  ui,
  actions,
  review
}) => {
  const { refreshing, onBusyChange, onClose } = ui
  const {
    onPlay,
    onToggleFavorite,
    onToggleSuperFavorite,
    onSetThumbnail,
    onSetStatus,
    onSetWatched,
    onMovePart,
    onReorderPartsBulk,
    onRemovePart,
    onRemoveUnavailableParts,
    onCheckAvailability,
    onAddParts,
    onRefresh,
    onAddCandidate,
    onDiscardCandidate,
    onUpdateAliases,
    onUpdateOriginCountry,
    onUpdateTitle,
    onUpdateNote,
    onUpdateRating,
    onToggleTag,
    onCreateTag,
    onFillDurations,
    onDelete,
    onOpenSeries
  } = actions
  const { reviewRemaining, onReviewNext, initialCandidates, onNewsHandled } = review
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [pendingStatus, setPendingStatus] = useState<SeriesStatus | null>(null)
  const handleClose = () => {
    if (!refreshing) onClose()
  }
  useSheet(handleClose)

  const seriesRef = useRef(series)
  const fillDurationsRef = useRef(onFillDurations)

  useEffect(() => {
    seriesRef.current = series
    fillDurationsRef.current = onFillDurations
  }, [series, onFillDurations])

  useEffect(() => {
    void fillDurationsRef.current(seriesRef.current)
  }, [series.id])

  const total = series.parts.length
  const watched = watchedCount(series)
  const complete = isSeriesComplete(series)
  const status = seriesStatus(series)
  const progress = progressPercent(series)

  const totalDuration = series.parts.reduce(
    (sum, part) => sum + (part.durationSeconds ?? 0),
    0
  )
  const missingDurations = series.parts.filter((part) => part.durationSeconds == null).length
  const totalLabel = formatDuration(totalDuration)
  const durationLabel = totalLabel
    ? `${totalLabel}${missingDurations > 0 ? '+' : ''}`
    : undefined
  const durationCaption =
    missingDurations === 0
      ? t('series.stats.duration_caption_total')
      : missingDurations === series.parts.length
        ? t('series.stats.duration_caption_none')
        : t('series.stats.duration_caption_partial')

  const expectedTotal = series.parts.reduce(
    (max, part) => Math.max(max, part.totalParts ?? 0),
    0
  )
  const publishedLabel = formatDate(
    series.parts
      .map((part) => part.publishedAt)
      .filter((date): date is string => Boolean(date))
      .sort()[0]
  )

  function handleDelete() {
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    onDelete(series.id)
  }

  function handleSetStatus(option: SeriesStatus) {
    if (option !== 'completed' && complete && pendingStatus !== option) {
      setPendingStatus(option)
      return
    }

    setPendingStatus(null)
    onSetStatus(series.id, option)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="series-sheet-title"
      inert={refreshing}
    >
      <button
        type="button"
        onClick={handleClose}
        aria-label={UI_LABELS.close}
        className="absolute inset-0 animate-fade-in bg-overlay/70 backdrop-blur-sm"
      />

      <div className="no-scrollbar relative max-h-[92dvh] w-full max-w-md animate-sheet-up overflow-y-auto overscroll-contain rounded-t-3xl border-t border-line bg-surface pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <SeriesSheetHeader title={series.title} complete={complete} onClose={handleClose} />

        <div className="px-4 pt-4">
          <SeriesReviewNotice reviewRemaining={reviewRemaining} onReviewNext={onReviewNext} />

          <SeriesCover
            series={series}
            watched={watched}
            total={total}
            onToggleFavorite={onToggleFavorite}
            onToggleSuperFavorite={onToggleSuperFavorite}
            onSetThumbnail={onSetThumbnail}
          />

          <SeriesPlaybackBar
            series={series}
            complete={complete}
            progress={progress}
            onPlay={onPlay}
          />

          <SeriesMeta
            series={series}
            channels={collectSeriesChannels(series)}
            publishedLabel={publishedLabel}
            status={status}
            pendingStatus={pendingStatus}
            total={total}
            complete={complete}
            tags={tags}
            onUpdateOriginCountry={onUpdateOriginCountry}
            onSetStatus={handleSetStatus}
            onToggleTag={onToggleTag}
            onCreateTag={onCreateTag}
          />

          <SeriesStats
            total={total}
            expectedTotal={expectedTotal}
            watched={watched}
            durationLabel={durationLabel}
            durationCaption={durationCaption}
          />

          <SeriesTitleEditor
            key={`title-${series.id}`}
            series={series}
            onUpdateTitle={onUpdateTitle}
          />

          <SeriesPersonalNote
            key={`note-${series.id}`}
            series={series}
            onUpdateRating={onUpdateRating}
            onUpdateNote={onUpdateNote}
          />

          <SeriesAliasesEditor
            key={`aliases-${series.id}`}
            series={series}
            onUpdateAliases={onUpdateAliases}
          />

          <SeriesPartsList
            series={series}
            onPlay={onPlay}
            onSetWatched={onSetWatched}
            onMovePart={onMovePart}
            onReorderPartsBulk={onReorderPartsBulk}
            onRemovePart={onRemovePart}
            onRemoveUnavailableParts={onRemoveUnavailableParts}
            onCheckAvailability={onCheckAvailability}
            onAddParts={onAddParts}
          />

          <SeriesRefreshPanel
            key={`refresh-${series.id}`}
            series={series}
            semanticConfigured={APP_CONFIGURATION.semanticConfigured}
            initialCandidates={initialCandidates}
            onRefresh={onRefresh}
            onAddCandidate={onAddCandidate}
            onDiscardCandidate={onDiscardCandidate}
            onBusyChange={onBusyChange}
            onNewsHandled={onNewsHandled}
          />

          <SimilarSeriesSection
            series={similarSeries}
            tags={tags}
            onOpen={onOpenSeries}
            onPlay={onPlay}
            onToggleFavorite={onToggleFavorite}
          />

          <SeriesFooterActions
            confirmingDelete={confirmingDelete}
            onAddParts={() => onAddParts(series)}
            onDelete={handleDelete}
            onShare={() =>
              void shareSeries(series).catch((error) => {
                console.warn('[cdramalist]', error)
              })
            }
          />
        </div>
      </div>
    </div>
  )
}
