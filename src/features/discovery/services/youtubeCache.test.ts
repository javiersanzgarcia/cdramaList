import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  clearYouTubeCache,
  readYouTubeCache,
  writeYouTubeCache
} from '@/features/discovery/services/youtubeCache'
import { useAppStore } from '@/store/appStore'

describe('youtubeCache', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    clearYouTubeCache()
  })

  it('guarda y recupera respuestas mientras no caducan', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000)
    writeYouTubeCache('videos:abc', { items: [{ id: 'abc' }] })

    expect(readYouTubeCache<{ items: { id: string }[] }>('videos:abc', 10_000)).toEqual({
      items: [{ id: 'abc' }]
    })
  })

  it('descarta respuestas caducadas', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000)
    writeYouTubeCache('videos:abc', { items: [] })
    vi.spyOn(Date, 'now').mockReturnValue(12_000)

    expect(readYouTubeCache('videos:abc', 10_000)).toBeUndefined()
  })

  it('invalida la caché al guardar series', () => {
    writeYouTubeCache('channels:abc', { items: [] })

    useAppStore.getState().setSeries([])

    expect(readYouTubeCache('channels:abc', 10_000)).toBeUndefined()
  })
})
