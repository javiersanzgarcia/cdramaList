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
  fetchChannelPlaylists: vi.fn(),
  fetchChannelUploads: vi.fn(),
  fetchPlaylistVideos: vi.fn()
}))
vi.mock('@/features/discovery/services/synonyms', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/discovery/services/synonyms')>()
  return { ...actual, fetchSynonyms: vi.fn() }
})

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
import {
  DEEP_CHANNEL_UPLOAD_LIMIT,
  DEEP_PLAYLIST_LIMIT
} from '@/features/discovery/services/constants'

const series: Series = {
  id: 'serie',
  title: 'Drama Coreano',
  aliases: [
    'Alias Uno',
    'Alias Dos',
    'Alias Tres',
    'Alias Cuatro',
    'Alias Cinco',
    'Alias Seis'
  ],
  channelId: 'canal',
  channelTitle: 'Canal',
  parts: [
    {
      videoId: 'vid0000001',
      title: 'Drama Coreano Parte 1',
      partNumber: 1,
      publishedAt: '2026-01-01T00:00:00Z',
      addedAt: 1
    },
    {
      videoId: 'vid0000002',
      title: 'Drama Coreano Parte 2',
      partNumber: 2,
      publishedAt: '2026-01-02T00:00:00Z',
      addedAt: 2
    }
  ],
  watched: [],
  favorite: false,
  createdAt: 1,
  updatedAt: 1
}

const playlistVideo: VideoMeta = {
  videoId: 'vid0000010',
  title: 'Título sin relación léxica',
  channelId: 'canal',
  channelTitle: 'Canal',
  publishedAt: '2025-12-01T00:00:00Z'
}

const channelVideo: VideoMeta = {
  videoId: 'vid0000020',
  title: 'Vídeo antiguo del canal',
  channelId: 'canal',
  channelTitle: 'Canal',
  publishedAt: '2025-11-01T00:00:00Z'
}

function resetMocks() {
  vi.mocked(fetchVideosByIds).mockResolvedValue(new Map())
  vi.mocked(fetchChannelUploads).mockResolvedValue([])
  vi.mocked(fetchChannelPlaylists).mockResolvedValue([])
  vi.mocked(fetchPlaylistVideos).mockResolvedValue([])
  vi.mocked(fetchSynonyms).mockResolvedValue(new Map())
  vi.mocked(searchYouTubeVideos).mockResolvedValue([])
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('playlist real, fecha y búsqueda profunda', () => {
  it('consulta playlistItems en cada actualización y propone vídeos de la lista sin filtro léxico', async () => {
    resetMocks()
    vi.mocked(fetchPlaylistVideos).mockResolvedValue([playlistVideo])

    const update = await discoverSeriesUpdates(
      { ...series, playlistId: 'PLserie123' },
      'clave'
    )

    expect(fetchPlaylistVideos).toHaveBeenCalledWith('PLserie123', 'clave', expect.any(Number))
    expect(update.playlistId).toBe('PLserie123')
    expect(update.candidates).toEqual([
      expect.objectContaining({ videoId: 'vid0000010', source: 'playlist' })
    ])
  })

  it('usa publishedAfter en búsquedas normales y descarta resultados antiguos de búsqueda salvo huecos', async () => {
    resetMocks()
    vi.mocked(searchYouTubeVideos).mockResolvedValue([
      {
        ...channelVideo,
        videoId: 'vid0000003',
        title: 'Drama Coreano Parte 3',
        publishedAt: '2026-01-03T00:00:00Z'
      },
      {
        ...channelVideo,
        videoId: 'vid0000020old',
        title: 'Drama Coreano antiguo',
        publishedAt: '2025-11-01T00:00:00Z'
      }
    ])

    const update = await discoverSeriesUpdates(series, 'clave')

    const options = vi.mocked(searchYouTubeVideos).mock.calls[0][2]
    expect(options).toEqual(
      expect.objectContaining({ publishedAfter: '2026-01-02T00:00:00Z', channelId: 'canal' })
    )
    expect(update.added.map((part) => part.videoId)).toContain('vid0000003')
    expect(update.candidates.map((candidate) => candidate.videoId)).not.toContain(
      'vid0000020old'
    )
  })

  it('no usa publishedAfter cuando hay huecos y detecta la parte que falta', async () => {
    resetMocks()
    vi.mocked(fetchChannelUploads).mockResolvedValue([
      channelVideo,
      {
        ...channelVideo,
        videoId: 'vid0000003',
        title: 'Drama Coreano Parte 3',
        publishedAt: '2025-12-15T00:00:00Z'
      }
    ])

    const update = await discoverSeriesUpdates(
      {
        ...series,
        parts: [
          series.parts[0],
          { ...series.parts[1], partNumber: 4, title: 'Drama Coreano Parte 4' }
        ]
      },
      'clave'
    )

    const options = vi.mocked(searchYouTubeVideos).mock.calls[0][2]
    expect(options).not.toHaveProperty('publishedAfter')
    expect(update.added.map((part) => part.videoId)).toContain('vid0000003')
  })

  it('detecta la playlist del canal en modo profundo y amplía el escaneo sin publishedAfter', async () => {
    resetMocks()
    vi.mocked(fetchChannelPlaylists).mockResolvedValue([
      { playlistId: 'PLserie123', title: 'Drama Coreano completa' },
      { playlistId: 'PLotra', title: 'Recopilación de cocina' }
    ])
    vi.mocked(fetchPlaylistVideos).mockResolvedValue([playlistVideo])

    const update = await discoverSeriesUpdates(series, 'clave', undefined, { deep: true })

    expect(fetchChannelUploads).toHaveBeenCalledWith('canal', 'clave', DEEP_CHANNEL_UPLOAD_LIMIT)
    expect(fetchChannelPlaylists).toHaveBeenCalledWith('canal', 'clave')
    expect(fetchPlaylistVideos).toHaveBeenCalledWith('PLserie123', 'clave', DEEP_PLAYLIST_LIMIT)
    expect(update.playlistId).toBe('PLserie123')
    // Con fuentes baratas ya útiles, limita las búsquedas globales.
    expect(searchYouTubeVideos).toHaveBeenCalledTimes(2)
    for (const [, , options] of vi.mocked(searchYouTubeVideos).mock.calls) {
      expect(options).not.toHaveProperty('publishedAfter')
      expect(options).toEqual(expect.objectContaining({ order: 'date' }))
    }
  })
})
