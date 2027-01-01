import { useEffect, useState } from 'react'

import { youtubeThumbnail } from '@/features/discovery/services/youtube'
import { partLabel } from '@/features/series/services/parts'

import type { Series } from '@/features/series/types'

interface SeriesCoverOption {
  videoId: string
  label: string
  thumbnail: string
}

interface UseSeriesCoverOptions {
  series: Series
  onSetThumbnail: (id: string, thumbnail: string) => void
}

interface UseSeriesCoverResult {
  coverPickerOpen: boolean
  coverOpen: boolean
  coverOptions: SeriesCoverOption[]
  toggleCoverPicker: () => void
  openCover: () => void
  closeCover: () => void
  selectCover: (thumbnail: string) => void
}

export function useSeriesCover({
  series,
  onSetThumbnail
}: UseSeriesCoverOptions): UseSeriesCoverResult {
  const [coverPickerOpen, setCoverPickerOpen] = useState(false)
  const [coverOpen, setCoverOpen] = useState(false)
  const coverOptions = series.parts.map((part, index) => ({
    videoId: part.videoId,
    label: partLabel(part, index),
    thumbnail: part.thumbnail ?? youtubeThumbnail(part.videoId)
  }))

  useEffect(() => {
    if (!coverOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation()
        setCoverOpen(false)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [coverOpen])

  function toggleCoverPicker() {
    setCoverPickerOpen((open) => !open)
  }

  function openCover() {
    setCoverOpen(true)
  }

  function closeCover() {
    setCoverOpen(false)
  }

  function selectCover(thumbnail: string) {
    onSetThumbnail(series.id, thumbnail)
    setCoverPickerOpen(false)
  }

  return {
    coverPickerOpen,
    coverOpen,
    coverOptions,
    toggleCoverPicker,
    openCover,
    closeCover,
    selectCover
  }
}
