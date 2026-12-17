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
import * as Icon from '@/components/Icons'
import { YOUTUBE_WATCH_URL } from '@/features/playback/services/constants'
import { PlayerControls } from '@/features/playback/components/PlayerControls'
import { PlayerDescription } from '@/features/playback/components/PlayerDescription'
import { PlayerHeader } from '@/features/playback/components/PlayerHeader'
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
          {playerError && (
            <div className="mb-3 flex items-start gap-2 rounded-2xl border border-warning/20 bg-warning/5 px-3 py-2.5 text-[11px] leading-relaxed text-warning-softer/85">
              <Icon.Info className="mt-0.5 size-4 shrink-0" />
              <span>
                Este vídeo no se puede reproducir aquí (puede tener restricciones).{' '}
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline underline-offset-2"
                >
                  {t('playback.player.open_in_youtube')}
                </a>
                .
              </span>
            </div>
          )}

          {endedVideoId === part.videoId && !hasNext && (
            <div className="mb-3 flex items-center gap-2 rounded-2xl border border-success/20 bg-success/10 px-3 py-2.5 text-[11px] font-medium text-success-soft">
              <Icon.Check className="size-4 shrink-0" />
              {t('playback.player.ended_no_next')}
            </div>
          )}

          {endedVideoId === part.videoId && hasNext && !autoNext && (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-brand/20 bg-brand/10 px-3 py-2.5 text-[11px] text-brand-softer">
              <span className="font-medium">{t('playback.player.part_ended')}</span>
              <button
                type="button"
                onClick={() => goTo(safeIndex + 1, false)}
                className="shrink-0 rounded-full bg-brand px-3 py-1.5 font-semibold text-ink-bright transition hover:bg-brand-bright active:scale-95"
              >
                {t('playback.player.next_part')}
              </button>
            </div>
          )}

          {complete && !(endedVideoId === part.videoId && !hasNext) && (
            <div className="mb-3 flex items-center gap-2 rounded-2xl border border-success/20 bg-success/5 px-3 py-2.5 text-[11px] font-medium text-success-softer/90">
              <Icon.Check className="size-4 shrink-0" />
              {t('playback.player.all_completed')}
            </div>
          )}

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-soft">
                {partLabel(part, safeIndex)}
                {duration && <span className="ml-1.5 text-ink-subtle">· {duration}</span>}
              </p>
              <h2 className="mt-1 text-base font-semibold leading-snug text-ink">
                {part.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onSetWatched(series.id, part.videoId, !watched)}
              aria-pressed={watched}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[11px] font-semibold transition active:scale-95 ${
                watched
                  ? 'border-success/30 bg-success/10 text-success-soft'
                  : 'border-line bg-surface text-ink-muted hover:text-ink-strong'
              }`}
            >
              <Icon.Check className="size-3.5" />
              {watched ? t('playback.player.marked') : t('playback.player.mark_button')}
            </button>
          </div>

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
