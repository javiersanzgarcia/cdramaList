import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Series } from '@/features/series/types'
import type { VideoMeta } from '@/features/discovery/types'

vi.mock('@/features/discovery/services/youtubeApi', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/discovery/services/youtubeApi')>()
  return {
    ...actual,
    fetchVideosByIds: vi.fn(),
    searchYouTubeVideos: vi.fn()
  }
})
vi.mock('@/features/discovery/services/youtubePlaylists', () => ({
  fetchChannelUploads: vi.fn()
}))
vi.mock('@/features/discovery/services/synonyms', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/discovery/services/synonyms')>()
  return { ...actual, fetchSynonyms: vi.fn() }
})

import { discoverSeriesUpdates } from '@/features/discovery/services/seriesUpdates'
import {
  fetchVideosByIds,
  searchYouTubeVideos
} from '@/features/discovery/services/youtubeApi'
import { fetchChannelUploads } from '@/features/discovery/services/youtubePlaylists'
import { fetchSynonyms } from '@/features/discovery/services/synonyms'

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

const channelVideo: VideoMeta = {
  videoId: 'nuevo123456',
  title: 'Candidato del canal',
  channelId: 'canal',
  channelTitle: 'Canal'
}

describe('presupuesto adaptativo de búsquedas', () => {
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

  it('respeta el límite explícito del modo masivo', async () => {
    vi.mocked(fetchVideosByIds).mockResolvedValue(new Map())
    vi.mocked(fetchChannelUploads).mockResolvedValue([])
    vi.mocked(fetchSynonyms).mockResolvedValue(new Map())
    vi.mocked(searchYouTubeVideos).mockResolvedValue([])

    await discoverSeriesUpdates(series, 'clave', undefined, { maxGlobalSearches: 1 })

    expect(searchYouTubeVideos).toHaveBeenCalledTimes(1)
  })
})
