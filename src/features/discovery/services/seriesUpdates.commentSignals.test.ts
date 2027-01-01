import { afterEach, describe, expect, it, vi } from 'vitest'

import { discoverSeriesUpdates } from '@/features/discovery/services/seriesUpdates'
import {
  fetchTopComment,
  fetchVideosByIds,
  searchYouTubeVideos
} from '@/features/discovery/services/youtubeApi'
import { fetchChannelUploads } from '@/features/discovery/services/youtubePlaylists'

import type { Series } from '@/features/series/types'
import type { VideoMeta } from '@/features/discovery/types'

vi.mock('@/features/discovery/services/youtubeApi', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/discovery/services/youtubeApi')>()
  return {
    ...actual,
    fetchVideosByIds: vi.fn(),
    fetchTopComment: vi.fn(),
    searchYouTubeVideos: vi.fn()
  }
})
vi.mock('@/features/discovery/services/youtubePlaylists', () => ({
  fetchChannelPlaylists: vi.fn().mockResolvedValue([]),
  fetchChannelUploads: vi.fn().mockResolvedValue([]),
  fetchPlaylistVideos: vi.fn().mockResolvedValue([])
}))
vi.mock('@/features/discovery/services/synonyms', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/discovery/services/synonyms')>()
  return { ...actual, fetchSynonyms: vi.fn().mockResolvedValue(new Map()) }
})

const firstVideo: VideoMeta = {
  videoId: 'Yo8HkbDRy4U',
  title: 'Las plantas me hablaban y así salvé a mi familia del hambre 🌱',
  channelId: 'UCcosecha',
  channelTitle: 'Cosecha Drama',
  publishedAt: '2026-11-01T10:00:00Z',
  durationSeconds: 600
}

const secondVideo: VideoMeta = {
  videoId: 'sTLDCURbU98',
  title: '【Season2】 Ellos comían corteza y yo cultivaba en mi invernadero 🌱',
  channelId: 'UCcosecha',
  channelTitle: 'Cosecha Drama',
  publishedAt: '2026-11-03T10:00:00Z',
  durationSeconds: 610
}

const series: Series = {
  id: 'serie',
  title: 'Las plantas me hablaban',
  aliases: [],
  channelId: 'UCcosecha',
  channelTitle: 'Cosecha Drama',
  parts: [
    {
      videoId: firstVideo.videoId,
      title: firstVideo.title,
      publishedAt: firstVideo.publishedAt,
      durationSeconds: firstVideo.durationSeconds,
      addedAt: 1
    }
  ],
  watched: [],
  favorite: false,
  createdAt: 1,
  updatedAt: 1
}

function resetMocks() {
  vi.mocked(fetchVideosByIds).mockResolvedValue(
    new Map([
      [firstVideo.videoId, firstVideo],
      [secondVideo.videoId, secondVideo]
    ])
  )
  vi.mocked(fetchTopComment).mockResolvedValue(undefined)
  vi.mocked(searchYouTubeVideos).mockResolvedValue([])
  vi.mocked(fetchChannelUploads).mockResolvedValue([])
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('detección de temporadas por comentario y marcador de temporada', () => {
  it('propone la segunda parte enlazada en el comentario principal sin búsquedas globales', async () => {
    resetMocks()
    vi.mocked(fetchTopComment).mockResolvedValue(
      'Temporada 1: https://youtu.be/Yo8HkbDRy4U?si=abc\nTemporada 2: https://youtu.be/sTLDCURbU98?si=xyz'
    )
    vi.mocked(fetchChannelUploads).mockResolvedValue([firstVideo, secondVideo])
    vi.mocked(fetchVideosByIds).mockImplementation(async (ids) => {
      const map = new Map<string, VideoMeta>()
      if (ids.includes(firstVideo.videoId)) map.set(firstVideo.videoId, firstVideo)
      if (ids.includes(secondVideo.videoId)) map.set(secondVideo.videoId, secondVideo)
      return map
    })

    const update = await discoverSeriesUpdates(series, 'clave')

    expect(fetchTopComment).toHaveBeenCalledWith(firstVideo.videoId, 'clave')
    expect(searchYouTubeVideos).not.toHaveBeenCalled()
    expect(update.candidates).toEqual([
      expect.objectContaining({
        videoId: secondVideo.videoId,
        partNumber: 2,
        source: 'comment'
      })
    ])
    expect(update.candidates[0].score).toBeGreaterThanOrEqual(50)
  })

  it('propone Season2 por mismo canal y marcador de temporada aunque no haya comentario', async () => {
    resetMocks()
    vi.mocked(fetchChannelUploads).mockResolvedValue([firstVideo, secondVideo])

    const update = await discoverSeriesUpdates(series, 'clave', undefined, {
      maxGlobalSearches: 0
    })

    expect(searchYouTubeVideos).not.toHaveBeenCalled()
    expect(update.candidates).toEqual([
      expect.objectContaining({
        videoId: secondVideo.videoId,
        partNumber: 2,
        source: 'channel'
      })
    ])
  })

  it('completa la duración de los candidatos que no la traían de origen', async () => {
    resetMocks()
    vi.mocked(fetchChannelUploads).mockResolvedValue([
      firstVideo,
      { ...secondVideo, durationSeconds: undefined }
    ])

    const update = await discoverSeriesUpdates(series, 'clave', undefined, {
      maxGlobalSearches: 0
    })

    expect(update.candidates[0]).toEqual(
      expect.objectContaining({ videoId: secondVideo.videoId, durationSeconds: 610 })
    )
  })

  it('no propone vídeos de otro canal o sin la firma de la serie', async () => {
    resetMocks()
    vi.mocked(fetchChannelUploads).mockResolvedValue([
      firstVideo,
      {
        ...secondVideo,
        videoId: 'other000001',
        channelId: 'UCotro',
        channelTitle: 'Otro canal',
        title: '【Season2】 Otra historia completamente distinta 🎬'
      }
    ])

    const update = await discoverSeriesUpdates(series, 'clave', undefined, {
      maxGlobalSearches: 0
    })

    expect(update.candidates).toEqual([])
  })

  it('descarta ruido del mismo canal con metadatos parecidos y sin marcador de temporada', async () => {
    resetMocks()
    const noise: VideoMeta[] = Array.from({ length: 12 }, (_, index) => ({
      videoId: `ruido${String(index + 1).padStart(6, '0')}`,
      title: `Historia sin relación ${index + 1} · Episodio ${index + 2} 🎬`,
      channelId: 'UCcosecha',
      channelTitle: 'Cosecha Drama',
      description: 'Temporada 2: suscríbete y descubre más historias 🌱',
      publishedAt: '2026-11-04T10:00:00Z',
      durationSeconds: 595 + index
    }))
    vi.mocked(fetchChannelUploads).mockResolvedValue([firstVideo, secondVideo, ...noise])
    vi.mocked(searchYouTubeVideos).mockResolvedValue(noise)

    const update = await discoverSeriesUpdates(series, 'clave', undefined, {
      maxGlobalSearches: 1
    })

    expect(update.candidates.map((candidate) => candidate.videoId)).toEqual([
      secondVideo.videoId
    ])
  })

  it('no usa emojis compartidos ni duración parecida para proponer candidatos', async () => {
    resetMocks()
    vi.mocked(fetchChannelUploads).mockResolvedValue([
      firstVideo,
      {
        ...secondVideo,
        videoId: 'ruido000050',
        title: 'Otra historia del canal con el mismo símbolo 🌱',
        description: 'Otra temporada más 🌱',
        durationSeconds: 605
      }
    ])

    const update = await discoverSeriesUpdates(series, 'clave', undefined, {
      maxGlobalSearches: 0
    })

    expect(update.candidates).toEqual([])
  })

  it('detecta Season2 aunque los títulos no compartan ningún emoji', async () => {
    resetMocks()
    vi.mocked(fetchChannelUploads).mockResolvedValue([
      firstVideo,
      { ...secondVideo, title: '【Season2】 Ellos comían corteza y yo cultivaba' }
    ])

    const update = await discoverSeriesUpdates(series, 'clave', undefined, {
      maxGlobalSearches: 0
    })

    expect(update.candidates.map((candidate) => candidate.videoId)).toEqual([
      secondVideo.videoId
    ])
  })

  it('descarta enlaces del comentario de otros canales sin marcador de temporada y limita el total', async () => {
    resetMocks()
    const unrelatedFromOtherChannel: VideoMeta = {
      ...secondVideo,
      videoId: 'other000002',
      channelId: 'UCotro',
      channelTitle: 'Otro canal',
      title: 'Vídeo promocional sin relación 🌱'
    }
    const links = [
      'other000002',
      'ruido000001',
      'sTLDCURbU98',
      'ruido000002',
      'ruido000003',
      'ruido000004'
    ]
    vi.mocked(fetchTopComment).mockResolvedValue(
      links.map((id) => `https://youtu.be/${id}`).join('\n')
    )
    vi.mocked(fetchVideosByIds).mockImplementation(async (ids) => {
      const map = new Map<string, VideoMeta>()
      if (ids.includes(firstVideo.videoId)) map.set(firstVideo.videoId, firstVideo)
      if (ids.includes(secondVideo.videoId)) map.set(secondVideo.videoId, secondVideo)
      if (ids.includes(unrelatedFromOtherChannel.videoId)) {
        map.set(unrelatedFromOtherChannel.videoId, unrelatedFromOtherChannel)
      }
      for (const id of ['ruido000001', 'ruido000002', 'ruido000003', 'ruido000004']) {
        if (ids.includes(id)) {
          map.set(id, {
            ...secondVideo,
            videoId: id,
            title: `Enlace del canal ${id} 🌱`
          })
        }
      }
      return map
    })
    vi.mocked(fetchChannelUploads).mockResolvedValue([])

    const update = await discoverSeriesUpdates(series, 'clave', undefined, {
      maxGlobalSearches: 0
    })

    expect(update.candidates.map((candidate) => candidate.videoId)).not.toContain(
      unrelatedFromOtherChannel.videoId
    )
    expect(update.candidates.map((candidate) => candidate.videoId)).not.toContain(
      'ruido000004'
    )
    expect(update.candidates.map((candidate) => candidate.videoId)).toContain(
      secondVideo.videoId
    )
  })
})
