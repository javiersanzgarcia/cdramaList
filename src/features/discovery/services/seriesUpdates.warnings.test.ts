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
  aliases: [],
  channelId: 'canal',
  channelTitle: 'Canal',
  parts: [{ videoId: 'abcdefghijk', title: 'Parte 1', addedAt: 1 }],
  watched: [],
  favorite: false,
  createdAt: 1,
  updatedAt: 1
}

describe('discoverSeriesUpdates', () => {
  beforeEach(() => {
    vi.mocked(fetchChannelPlaylists).mockResolvedValue([])
    vi.mocked(fetchPlaylistVideos).mockResolvedValue([])
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('avisa cuando falla la actualización de los vídeos de referencia', async () => {
    vi.mocked(fetchVideosByIds).mockRejectedValue(new Error('sin metadatos'))
    vi.mocked(fetchChannelUploads).mockResolvedValue([])
    vi.mocked(fetchSynonyms).mockResolvedValue(new Map())
    vi.mocked(searchYouTubeVideos).mockResolvedValue([
      {
        videoId: 'nuevo123456',
        title: 'Drama Coreano',
        channelId: 'canal',
        channelTitle: 'Canal'
      }
    ])
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const update = await discoverSeriesUpdates(series, 'clave')

    expect(update.warnings).toContain(
      'No se han podido actualizar los títulos y canales de las partes de referencia.'
    )
    expect(update.added.map((part) => part.videoId)).toContain('nuevo123456')
  })

  it('acepta una continuación del mismo canal por numeración aunque el título cambie', async () => {
    vi.mocked(fetchVideosByIds).mockResolvedValue(new Map())
    vi.mocked(fetchChannelUploads).mockResolvedValue([
      {
        videoId: 'cap6nuevo00',
        title: 'Nombre localizado distinto Capítulo 6',
        channelId: 'canal',
        channelTitle: 'Canal',
        publishedAt: '2026-06-01T00:00:00Z'
      }
    ])
    vi.mocked(fetchSynonyms).mockResolvedValue(new Map())
    vi.mocked(searchYouTubeVideos).mockResolvedValue([])

    const numberedSeries: Series = {
      ...series,
      title: 'Drama Coreano',
      parts: [
        {
          videoId: 'abcdefghijk',
          title: 'Drama Coreano Capítulo 5',
          partNumber: 5,
          addedAt: 1,
          publishedAt: '2026-05-01T00:00:00Z'
        }
      ]
    }

    const update = await discoverSeriesUpdates(numberedSeries, 'clave')

    expect(update.candidates.map((candidate) => candidate.videoId)).toContain('cap6nuevo00')
  })
})
