import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Series } from '@/features/series/types'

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
})
