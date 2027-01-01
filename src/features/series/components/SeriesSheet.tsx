import { useSeriesSheet } from '@/features/series/hooks/useSeriesSheet'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { SeriesAliasesEditor } from '@/features/series/components/SeriesAliasesEditor'
import { SeriesFooterActions } from '@/features/series/components/SeriesFooterActions'
import { SeriesPersonalNote } from '@/features/series/components/SeriesPersonalNote'
import { SeriesPartsList } from '@/features/series/components/SeriesPartsList'
import { SeriesRefreshPanel } from '@/features/series/components/SeriesRefreshPanel'
import { SeriesReviewNotice } from '@/features/series/components/SeriesReviewNotice'
import { SeriesSheetDetails } from '@/features/series/components/SeriesSheetDetails'
import { SeriesSheetHeader } from '@/features/series/components/SeriesSheetHeader'
import { SeriesTitleEditor } from '@/features/series/components/SeriesTitleEditor'
import { SimilarSeriesSection } from '@/features/series/components/SimilarSeriesSection'
import { UI_LABELS } from '@/utils/constants'
import { APP_CONFIGURATION } from '@/config/appConfiguration'

import type React from 'react'
import type { ChapterCandidate, SeriesRefreshResult } from '@/features/discovery/types'
import type { Series, SeriesOriginCountry, SeriesStatus } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'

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
  const {
    confirmingDelete,
    pendingStatus,
    total,
    watched,
    complete,
    status,
    progress,
    handleClose,
    handleDelete,
    handleSetStatus,
    handleShare
  } = useSeriesSheet({
    series,
    refreshing,
    onClose,
    onDelete,
    onSetStatus,
    onFillDurations
  })
  const dialogRef = useDialogFocus<HTMLDivElement>()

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

      <div
        ref={dialogRef}
        className="no-scrollbar relative max-h-[92dvh] w-full max-w-md animate-sheet-up overflow-y-auto overscroll-contain rounded-t-3xl border-t border-line bg-surface pb-[calc(env(safe-area-inset-bottom)+1rem)]"
      >
        <SeriesSheetHeader title={series.title} complete={complete} onClose={handleClose} />

        <div className="px-4 pt-4">
          <SeriesReviewNotice reviewRemaining={reviewRemaining} onReviewNext={onReviewNext} />

          <SeriesSheetDetails
            series={series}
            tags={tags}
            watched={watched}
            total={total}
            complete={complete}
            progress={progress}
            status={status}
            pendingStatus={pendingStatus}
            onPlay={onPlay}
            onToggleFavorite={onToggleFavorite}
            onToggleSuperFavorite={onToggleSuperFavorite}
            onSetThumbnail={onSetThumbnail}
            onUpdateOriginCountry={onUpdateOriginCountry}
            onSetStatus={handleSetStatus}
            onToggleTag={onToggleTag}
            onCreateTag={onCreateTag}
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
            onShare={handleShare}
          />
        </div>
      </div>
    </div>
  )
}
