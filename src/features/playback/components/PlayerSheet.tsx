import { partLabel } from '@/features/series/services/parts'
import { PlayerControls } from '@/features/playback/components/PlayerControls'
import { PlayerCurrentPart } from '@/features/playback/components/PlayerCurrentPart'
import { PlayerDescription } from '@/features/playback/components/PlayerDescription'
import { PlayerHeader } from '@/features/playback/components/PlayerHeader'
import { PlayerNotices } from '@/features/playback/components/PlayerNotices'
import { PlayerPartsList } from '@/features/playback/components/PlayerPartsList'
import { YouTubePlayer } from '@/features/playback/components/YouTubePlayer'
import { usePlayerSheet } from '@/features/playback/hooks/usePlayerSheet'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { t } from '@/i18n'

import type React from 'react'
import type { PartMetaPatch, Series } from '@/features/series/types'

interface PlayerSheetProps {
  series: Series
  startIndex: number
  onClose: () => void
  onSetWatched: (seriesId: string, videoId: string, watched: boolean) => void
  onSavePosition: (seriesId: string, videoId: string, seconds: number) => void
  onUpdatePartMeta: (seriesId: string, videoId: string, patch: PartMetaPatch) => void
  onFillDurations: (series: Series) => Promise<void>
}

export const PlayerSheet: React.FC<PlayerSheetProps> = ({
  series,
  startIndex,
  onClose,
  onSetWatched,
  onSavePosition,
  onUpdatePartMeta,
  onFillDurations
}) => {
  const {
    part,
    safeIndex,
    total,
    watched,
    watchedTotal,
    complete,
    progress,
    duration,
    hasPrevious,
    hasNext,
    watchUrl,
    startSeconds,
    playerRef,
    playerError,
    description,
    descriptionLoading,
    endedVideoId,
    autoNext,
    handleClose,
    goTo,
    handleEnded,
    handlePlayerError
  } = usePlayerSheet({
    series,
    startIndex,
    onClose,
    onSetWatched,
    onSavePosition,
    onUpdatePartMeta,
    onFillDurations
  })
  const dialogRef = useDialogFocus<HTMLDivElement>({ active: Boolean(part) })

  if (!part) return null

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 overflow-y-auto bg-canvas"
      role="dialog"
      aria-modal="true"
      aria-label={`Reproductor de ${series.title}`}
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <PlayerHeader
          title={series.title}
          partLabel={partLabel(part, safeIndex)}
          channelTitle={part.channelTitle ?? series.channelTitle}
          watchUrl={watchUrl}
          onClose={handleClose}
        />

        <YouTubePlayer
          ref={playerRef}
          videoId={part.videoId}
          startSeconds={startSeconds}
          onEnded={handleEnded}
          onError={handlePlayerError}
          onProgress={(seconds) => onSavePosition(series.id, part.videoId, seconds)}
        />

        <div className="px-4 pt-3">
          <PlayerNotices
            playerError={playerError}
            watchUrl={watchUrl}
            endedCurrent={endedVideoId === part.videoId}
            hasNext={hasNext}
            autoNext={autoNext}
            complete={complete}
            onNextPart={() => goTo(safeIndex + 1, false)}
          />

          <PlayerCurrentPart
            part={part}
            index={safeIndex}
            duration={duration}
            watched={watched}
            onToggleWatched={() => onSetWatched(series.id, part.videoId, !watched)}
          />

          <PlayerDescription
            key={part.videoId}
            description={description}
            loading={descriptionLoading}
          />

          <PlayerControls
            complete={complete}
            progress={progress}
            watchedTotal={watchedTotal}
            total={total}
            hasPrevious={hasPrevious}
            hasNext={hasNext}
            onPrevious={() => goTo(safeIndex - 1)}
            onNext={() => goTo(safeIndex + 1)}
            onMarkNext={() => {
              onSetWatched(series.id, part.videoId, true)
              if (hasNext) goTo(safeIndex + 1, false)
            }}
          />
        </div>

        <section className="px-4 pt-6">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
              {t('playback.player.parts_title')}
            </h3>
            <span className="text-[11px] text-ink-faint">{watchedTotal} vistas</span>
          </div>

          <PlayerPartsList series={series} currentIndex={safeIndex} onGoTo={goTo} />
        </section>
      </div>
    </div>
  )
}
