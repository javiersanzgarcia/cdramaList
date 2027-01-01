import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { discoverSeriesUpdates } from '@/features/discovery/services/seriesUpdates'
import {
  fetchVideosByIds,
  searchYouTubeVideos
} from '@/features/discovery/services/youtubeApi'
import {
  fetchChannelPlaylists,
  fetchChannelUploads,
  fetchPlaylistVideos
} from '@/features/discovery/services/youtubePlaylists'
import { fetchSynonyms } from '@/features/discovery/services/synonyms'

import type { Series } from '@/features/series/types'
import type { VideoMeta } from '@/features/discovery/types'

vi.mock('@/features/discovery/services/youtubeApi', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/discovery/services/youtubeApi')>()
  return {
    ...actual,
    fetchVideosByIds: vi.fn(),
    fetchTopComment: vi.fn().mockResolvedValue(undefined),
    searchYouTubeVideos: vi.fn()
  }
})
vi.mock('@/features/discovery/services/youtubePlaylists', () => ({
  fetchChannelPlaylists: vi.fn(),
  fetchChannelUploads: vi.fn(),
  fetchPlaylistVideos: vi.fn()
}))
vi.mock('@/features/discovery/services/synonyms', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/discovery/services/synonyms')>()
  return { ...actual, fetchSynonyms: vi.fn() }
})

const series: Series = {
  id: 'serie',
  title: 'Drama Coreano',
  aliases: ['Alias Uno', 'Alias Dos'],
  channelId: 'canal',
  channelTitle: 'Canal',
  parts: [{ videoId: 'abcdefghijk', title: 'Parte 1', addedAt: 1 }],
  watched: [],
  favorite: false,
  createdAt: 1,
  updatedAt: 1
}

const numberedSeries: Series = {
  ...series,
  parts: [{ videoId: 'abcdefghijk', title: 'Parte 5', partNumber: 5, addedAt: 1 }]
}

const channelVideo: VideoMeta = {
  videoId: 'nuevo123456',
  title: 'Candidato del canal',
  channelId: 'canal',
  channelTitle: 'Canal'
}

describe('presupuesto adaptativo de búsquedas', () => {
  beforeEach(() => {
    vi.mocked(fetchChannelPlaylists).mockResolvedValue([])
    vi.mocked(fetchPlaylistVideos).mockResolvedValue([])
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('usa cuatro búsquedas cuando el canal no aporta capítulos', async () => {
    vi.mocked(fetchVideosByIds).mockResolvedValue(new Map())
    vi.mocked(fetchChannelUploads).mockResolvedValue([])
    vi.mocked(fetchSynonyms).mockResolvedValue(new Map())
    vi.mocked(searchYouTubeVideos).mockResolvedValue([])

    await discoverSeriesUpdates(series, 'clave')

    expect(searchYouTubeVideos).toHaveBeenCalledTimes(4)
  })

  it('reduce a dos búsquedas cuando el canal ya aporta capítulos', async () => {
    vi.mocked(fetchVideosByIds).mockResolvedValue(new Map())
    vi.mocked(fetchChannelUploads).mockResolvedValue([channelVideo])
    vi.mocked(fetchSynonyms).mockResolvedValue(new Map())
    vi.mocked(searchYouTubeVideos).mockResolvedValue([])

    await discoverSeriesUpdates(series, 'clave')

    expect(searchYouTubeVideos).toHaveBeenCalledTimes(2)
  })

  it('usa búsqueda acotada al canal e incluye el siguiente número', async () => {
    vi.mocked(fetchVideosByIds).mockResolvedValue(new Map())
    vi.mocked(fetchChannelUploads).mockResolvedValue([])
    vi.mocked(fetchSynonyms).mockResolvedValue(new Map())
    vi.mocked(searchYouTubeVideos).mockResolvedValue([])

    await discoverSeriesUpdates(numberedSeries, 'clave')

    expect(searchYouTubeVideos).toHaveBeenCalled()
    const calls = vi.mocked(searchYouTubeVideos).mock.calls
    expect(
      calls.some(([, , options]) => (options as { channelId?: string })?.channelId === 'canal')
    ).toBe(true)
    expect(calls.some(([query]) => String(query).includes('6'))).toBe(true)
  })

  it('respeta el límite explícito del modo masivo', async () => {
    vi.mocked(fetchVideosByIds).mockResolvedValue(new Map())
    vi.mocked(fetchChannelUploads).mockResolvedValue([])
    vi.mocked(fetchSynonyms).mockResolvedValue(new Map())
    vi.mocked(searchYouTubeVideos).mockResolvedValue([])

    await discoverSeriesUpdates(series, 'clave', undefined, { maxGlobalSearches: 1 })

    expect(searchYouTubeVideos).toHaveBeenCalledTimes(1)
  })
})
