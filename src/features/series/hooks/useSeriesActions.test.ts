import { act, renderHook } from '@testing-library/react'

import { useSeriesActions } from '@/features/series/hooks/useSeriesActions'
import { discoverSeriesUpdates } from '@/features/discovery/services/seriesUpdates'
import { YouTubeError } from '@/features/discovery/services/youtubeApi'

import type { Series, SeriesDraft } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'

vi.mock('@/features/discovery/services/seriesUpdates', () => ({
  discoverSeriesUpdates: vi.fn()
}))

vi.mock('@/features/discovery/hooks/useYouTubeConfiguration', () => ({
  useYouTubeConfiguration: () => ({
    apiKey: 'youtube-key',
    youtubeConfigured: true
  })
}))

function makeSeries(id: string, overrides: Partial<Series> = {}): Series {
  return {
    id,
    title: `Serie ${id}`,
    aliases: [],
    channelTitle: 'Canal',
    parts: [{ videoId: 'part-1', title: 'Parte 1', addedAt: 1 }],
    watched: [],
    favorite: true,
    createdAt: 1,
    updatedAt: 1,
    ...overrides
  }
}

function makeHook(initialSeries: Series[], tags: Tag[] = []) {
  let currentSeries = initialSeries
  const setSeries = vi.fn((next: Series[] | ((current: Series[]) => Series[])) => {
    currentSeries = typeof next === 'function' ? next(currentSeries) : next
  })
  const setSelectedSeriesId = vi.fn()
  const setPlayer = vi.fn()
  const setAddTargetId = vi.fn()
  const setAddOpen = vi.fn()
  const drive = {
    connected: false,
    syncNow: vi.fn()
  }

  const hook = renderHook(() =>
    useSeriesActions({
      series: initialSeries,
      setSeries,
      tags,
      drive,
      setSelectedSeriesId,
      setPlayer,
      setAddTargetId,
      setAddOpen
    })
  )

  return {
    ...hook,
    getSeries: () => currentSeries,
    setSelectedSeriesId,
    setPlayer,
    setAddTargetId,
    setAddOpen
  }
}

describe('useSeriesActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('detiene la actualización masiva al agotarse la cuota', async () => {
    const first = makeSeries('first')
    const second = makeSeries('second')
    const { result } = makeHook([first, second])
    vi.mocked(discoverSeriesUpdates).mockRejectedValueOnce(
      new YouTubeError('Cuota agotada', 'quotaExceeded')
    )

    let refreshResult:
      Awaited<ReturnType<typeof result.current.handleRefreshFavorites>> | undefined
    await act(async () => {
      refreshResult = await result.current.handleRefreshFavorites()
    })

    expect(discoverSeriesUpdates).toHaveBeenCalledTimes(1)
    expect(refreshResult).toMatchObject({
      failed: 1,
      updatedIds: [],
      remaining: 2,
      reviewed: 1
    })
    expect(refreshResult?.warnings[0]).toContain('Cuota diaria')
  })

  it('permite añadir, reproducir y guardar progreso en el mismo flujo', async () => {
    const { result, getSeries, setSelectedSeriesId, setPlayer, setAddOpen } = makeHook([])
    const draft: SeriesDraft = {
      title: 'Nueva serie',
      channelTitle: 'Canal',
      parts: [],
      source: 'manual',
      warnings: [],
      selectedIds: ['part-1']
    }
    const part = { videoId: 'part-1', title: 'Parte 1', addedAt: 1 }

    act(() => {
      result.current.handleSave(draft, 'Nueva serie', [part])
    })

    const created = getSeries()[0]
    expect(created.title).toBe('Nueva serie')
    expect(setSelectedSeriesId).toHaveBeenCalledWith(created.id)
    expect(setAddOpen).toHaveBeenCalledWith(false)

    act(() => {
      result.current.playSeries(created, 0)
      result.current.savePosition(created.id, part.videoId, 42)
    })

    expect(setPlayer).toHaveBeenCalledWith({ seriesId: created.id, index: 0 })
    expect(getSeries()[0]?.parts[0]?.playback?.seconds).toBe(42)
    expect(getSeries()[0]?.lastWatchedAt).toEqual(expect.any(Number))
  })
})
