import { useEffect, useRef, useState } from 'react'

import {
  isSeriesComplete,
  progressPercent,
  seriesStatus,
  watchedCount
} from '@/features/series/services/series'
import { useSheet } from '@/hooks/useSheet'
import { shareSeries } from '@/features/series/services/shareSeries'

import type { Series, SeriesStatus } from '@/features/series/types'

interface UseSeriesSheetOptions {
  series: Series
  refreshing: boolean
  onClose: () => void
  onDelete: (id: string) => void
  onSetStatus: (id: string, status: SeriesStatus) => void
  onFillDurations: (series: Series) => Promise<void>
}

interface UseSeriesSheetResult {
  confirmingDelete: boolean
  pendingStatus: SeriesStatus | null
  total: number
  watched: number
  complete: boolean
  status: SeriesStatus
  progress: number
  handleClose: () => void
  handleDelete: () => void
  handleSetStatus: (option: SeriesStatus) => void
  handleShare: () => void
}

export function useSeriesSheet({
  series,
  refreshing,
  onClose,
  onDelete,
  onSetStatus,
  onFillDurations
}: UseSeriesSheetOptions): UseSeriesSheetResult {
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [pendingStatus, setPendingStatus] = useState<SeriesStatus | null>(null)

  function handleClose() {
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

  function handleShare() {
    void shareSeries(series).catch((error) => {
      console.warn('[cdramalist]', error)
    })
  }

  return {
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
  }
}
