import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { formatDuration } from '@/utils/format'
import { partLabel } from '@/features/series/services/parts'
import {
  progressPercent,
  resumeSeconds,
  watchedCount
} from '@/features/series/services/series'
import { fetchVideoMeta } from '@/features/discovery/services/youtubeApi'
import { useSheet } from '@/hooks/useSheet'
import { YOUTUBE_WATCH_URL } from '@/features/playback/services/constants'
import { PlayerControls } from '@/features/playback/components/PlayerControls'
import { PlayerCurrentPart } from '@/features/playback/components/PlayerCurrentPart'
import { PlayerDescription } from '@/features/playback/components/PlayerDescription'
import { PlayerHeader } from '@/features/playback/components/PlayerHeader'
import { PlayerNotices } from '@/features/playback/components/PlayerNotices'
import { PlayerPartsList } from '@/features/playback/components/PlayerPartsList'
import {
  YouTubePlayer,
  type YouTubePlayerHandle
} from '@/features/playback/components/YouTubePlayer'
import type { PartMetaPatch, Series } from '@/features/series/types'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import { useAppStore } from '@/store/appStore'
import { t } from '@/i18n'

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
  const { apiKey, youtubeConfigured } = useYouTubeConfiguration()
  const autoNext = useAppStore((state) => state.autoNext)
  const [index, setIndex] = useState(startIndex)
  const [playerError, setPlayerError] = useState(false)
  const [description, setDescription] = useState('')
  const [descriptionLoading, setDescriptionLoading] = useState(false)
  const [endedVideoId, setEndedVideoId] = useState<string | null>(null)
  const [fetchedDuration, setFetchedDuration] = useState<{
    videoId: string
    seconds: number
  } | null>(null)
  const playerRef = useRef<YouTubePlayerHandle>(null)

  const seriesRef = useRef(series)
  const fillDurationsRef = useRef(onFillDurations)
  const updatePartMetaRef = useRef(onUpdatePartMeta)

  useEffect(() => {
    seriesRef.current = series
    fillDurationsRef.current = onFillDurations
    updatePartMetaRef.current = onUpdatePartMeta
  }, [series, onFillDurations, onUpdatePartMeta])

  useSheet(handleClose)

  useEffect(() => {
    void fillDurationsRef.current(seriesRef.current)
  }, [series.id])

  const total = series.parts.length
  const safeIndex = Math.min(Math.max(index, 0), Math.max(total - 1, 0))
  const part = series.parts[safeIndex]
  const partVideoId = part?.videoId

  useEffect(() => {
    const targetPart = seriesRef.current.parts[safeIndex]
    if (!targetPart || targetPart.videoId !== partVideoId) return

    let cancelled = false
    const needsDescription = !targetPart.description
    const needsDuration = targetPart.durationSeconds == null

    if (!needsDescription && !needsDuration) {
      setDescription(targetPart.description ?? '')
      setDescriptionLoading(false)
      return
    }

    if (!youtubeConfigured) {
      setDescription(targetPart.description ?? '')
      setDescriptionLoading(false)
      return
    }

    setDescription(targetPart.description ?? '')
    setDescriptionLoading(needsDescription)

    fetchVideoMeta(targetPart.videoId, apiKey)
      .then((meta) => {
        if (cancelled) return

        const current = seriesRef.current.parts[safeIndex]
        if (!current || current.videoId !== targetPart.videoId) return

        const text = meta.description?.trim()
        if (text && !current.description) setDescription(text)
        if (meta.durationSeconds) {
          setFetchedDuration({
            videoId: current.videoId,
            seconds: meta.durationSeconds
          })
        }

        const patch: PartMetaPatch = {}
        if (text && !current.description) patch.description = text
        if (meta.durationSeconds && current.durationSeconds == null) {
          patch.durationSeconds = meta.durationSeconds
        }
        if (Object.keys(patch).length > 0) {
          updatePartMetaRef.current(series.id, current.videoId, patch)
        }
      })
      .catch((cause) => {
        console.warn('[cdramalist]', cause)
      })
      .finally(() => {
        if (!cancelled) setDescriptionLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [partVideoId, safeIndex, apiKey, youtubeConfigured, series.id])

  if (!part) return null

  const watched = series.watched.includes(part.videoId)
  const watchedTotal = watchedCount(series)
  const complete = total > 0 && watchedTotal >= total
  const duration = formatDuration(
    part.durationSeconds ??
      (fetchedDuration?.videoId === part.videoId ? fetchedDuration.seconds : undefined)
  )
  const hasPrevious = safeIndex > 0
  const hasNext = safeIndex < total - 1
  const watchUrl = `${YOUTUBE_WATCH_URL}${part.videoId}`

  function saveCurrent() {
    const seconds = playerRef.current?.getTime()
    if (seconds && seconds > 0) onSavePosition(series.id, part.videoId, seconds)
  }

  function handleClose() {
    saveCurrent()
    onClose()
  }

  function goTo(nextIndex: number, save = true) {
    if (nextIndex < 0 || nextIndex >= total) return
    if (save) saveCurrent()
    setPlayerError(false)
    setEndedVideoId(null)
    setIndex(nextIndex)
  }

  function handleEnded() {
    onSetWatched(series.id, part.videoId, true)
    if (autoNext && hasNext) {
      setPlayerError(false)
      setEndedVideoId(null)
      setIndex(safeIndex + 1)
      return
    }
    setEndedVideoId(part.videoId)
  }

  return (
    <div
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
          startSeconds={resumeSeconds(series, safeIndex)}
          onEnded={handleEnded}
          onError={() => setPlayerError(true)}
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
            progress={progressPercent(series)}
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
