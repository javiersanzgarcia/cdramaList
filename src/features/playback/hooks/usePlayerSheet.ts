import { useEffect, useRef, useState, type RefObject } from 'react'

import { formatDuration } from '@/utils/format'
import {
  progressPercent,
  resumeSeconds,
  watchedCount
} from '@/features/series/services/series'
import { fetchVideoMeta } from '@/features/discovery/services/youtubeApi'
import { useSheet } from '@/hooks/useSheet'
import { YOUTUBE_WATCH_URL } from '@/features/playback/services/constants'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import { useAppStore } from '@/store/appStore'

import type { YouTubePlayerHandle } from '@/features/playback/components/YouTubePlayer'
import type { Part, PartMetaPatch, Series } from '@/features/series/types'

interface UsePlayerSheetOptions {
  series: Series
  startIndex: number
  onClose: () => void
  onSetWatched: (seriesId: string, videoId: string, watched: boolean) => void
  onSavePosition: (seriesId: string, videoId: string, seconds: number) => void
  onUpdatePartMeta: (seriesId: string, videoId: string, patch: PartMetaPatch) => void
  onFillDurations: (series: Series) => Promise<void>
}

interface UsePlayerSheetResult {
  part: Part | undefined
  safeIndex: number
  total: number
  watched: boolean
  watchedTotal: number
  complete: boolean
  progress: number
  duration: string | undefined
  hasPrevious: boolean
  hasNext: boolean
  watchUrl: string
  startSeconds: number
  playerRef: RefObject<YouTubePlayerHandle | null>
  playerError: boolean
  description: string
  descriptionLoading: boolean
  endedVideoId: string | null
  autoNext: boolean
  handleClose: () => void
  goTo: (nextIndex: number, save?: boolean) => void
  handleEnded: () => void
  handlePlayerError: () => void
}

export function usePlayerSheet({
  series,
  startIndex,
  onClose,
  onSetWatched,
  onSavePosition,
  onUpdatePartMeta,
  onFillDurations
}: UsePlayerSheetOptions): UsePlayerSheetResult {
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

  const total = series.parts.length
  const safeIndex = Math.min(Math.max(index, 0), Math.max(total - 1, 0))
  const part: Part | undefined = series.parts[safeIndex]
  const partVideoId = part?.videoId

  function saveCurrent() {
    const seconds = playerRef.current?.getTime()
    if (seconds && seconds > 0 && part) onSavePosition(series.id, part.videoId, seconds)
  }

  function handleClose() {
    saveCurrent()
    onClose()
  }

  useSheet(handleClose)

  useEffect(() => {
    void fillDurationsRef.current(seriesRef.current)
  }, [series.id])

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

  const watched = part ? series.watched.includes(part.videoId) : false
  const watchedTotal = watchedCount(series)
  const complete = total > 0 && watchedTotal >= total
  const progress = progressPercent(series)
  const duration = formatDuration(
    part?.durationSeconds ??
      (fetchedDuration?.videoId === part?.videoId ? fetchedDuration.seconds : undefined)
  )
  const hasPrevious = safeIndex > 0
  const hasNext = safeIndex < total - 1
  const watchUrl = `${YOUTUBE_WATCH_URL}${part?.videoId ?? ''}`
  const startSeconds = part ? resumeSeconds(series, safeIndex) : 0

  function goTo(nextIndex: number, save = true) {
    if (nextIndex < 0 || nextIndex >= total) return
    if (save) saveCurrent()
    setPlayerError(false)
    setEndedVideoId(null)
    setIndex(nextIndex)
  }

  function handleEnded() {
    if (!part) return
    onSetWatched(series.id, part.videoId, true)
    if (autoNext && hasNext) {
      setPlayerError(false)
      setEndedVideoId(null)
      setIndex(safeIndex + 1)
      return
    }
    setEndedVideoId(part.videoId)
  }

  function handlePlayerError() {
    setPlayerError(true)
  }

  return {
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
  }
}
