import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchPlaylist } from '@/features/discovery/model/youtubePlaylists'

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 })
}

const original5 = '🔥[持械入宋第5季首发]5人特战小队穿越古代乱世，救下绝美公主！'
const original1 = '🔥[持械入宋第1季首发]现代特战小队空降宋末，一夜翻盘守住全城！'
const localized5 = '¡5 Soldados Viajan al Pasado! ¡Arrasan el Campamento Enemigo!'
const localized1 = 'Temporada 1: ¡5 Comandos Modernos el Pasado!'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchPlaylist', () => {
  it('numera los capítulos por el título original aunque la traducción pierda el número', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        json({
          items: [
            {
              id: 'PLSE0dusfnMtU',
              snippet: {
                title: '🔥[持械入宋全季首发]',
                localized: { title: '5 soldados modernos viajan al pasado' },
                channelId: 'canal',
                channelTitle: '桃李爽剧ShortTV'
              },
              contentDetails: { itemCount: 2 }
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        json({
          items: [
            {
              id: 'item5',
              snippet: { title: original5, publishedAt: '2026-01-05T00:00:00Z' },
              contentDetails: { videoId: 'vid00000005' }
            },
            {
              id: 'item1',
              snippet: { title: original1, publishedAt: '2026-01-01T00:00:00Z' },
              contentDetails: { videoId: 'vid00000001' }
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        json({
          items: [
            {
              id: 'vid00000005',
              snippet: {
                title: original5,
                localized: { title: localized5 },
                channelId: 'canal',
                channelTitle: '桃李爽剧ShortTV',
                publishedAt: '2026-01-05T00:00:00Z'
              },
              contentDetails: { duration: 'PT10M' }
            },
            {
              id: 'vid00000001',
              snippet: {
                title: original1,
                localized: { title: localized1 },
                channelId: 'canal',
                channelTitle: '桃李爽剧ShortTV',
                publishedAt: '2026-01-01T00:00:00Z'
              },
              contentDetails: { duration: 'PT10M' }
            }
          ]
        })
      )
    vi.stubGlobal('fetch', fetchMock)

    const playlist = await fetchPlaylist('PLSE0dusfnMtU', 'clave')

    expect(playlist.parts).toHaveLength(2)
    expect(playlist.parts[0].partNumber).toBe(5)
    expect(playlist.parts[0].title).toBe(localized5)
    expect(playlist.parts[1].partNumber).toBe(1)
    expect(playlist.parts[1].title).toBe(localized1)
  })

  it('guarda el canal de cada vídeo cuando la lista mezcla canales', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        json({
          items: [
            {
              id: 'PLmix',
              snippet: {
                title: 'Lista mezclada',
                channelId: 'playlist-owner',
                channelTitle: 'Canal de la lista'
              },
              contentDetails: { itemCount: 2 }
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        json({
          items: [
            {
              id: 'item2',
              snippet: {
                title: 'Capítulo 2',
                channelId: 'playlist-owner',
                channelTitle: 'Canal de la lista',
                videoOwnerChannelId: 'c1',
                videoOwnerChannelTitle: 'Canal A',
                publishedAt: '2026-01-02T00:00:00Z'
              },
              contentDetails: { videoId: 'vid00000002' }
            },
            {
              id: 'item1',
              snippet: {
                title: 'Capítulo 1',
                channelId: 'playlist-owner',
                channelTitle: 'Canal de la lista',
                publishedAt: '2026-01-01T00:00:00Z'
              },
              contentDetails: { videoId: 'vid00000001' }
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        json({
          items: [
            {
              id: 'vid00000002',
              snippet: {
                title: 'Capítulo 2',
                channelId: 'c1',
                channelTitle: 'Canal A',
                publishedAt: '2026-01-02T00:00:00Z'
              },
              contentDetails: { duration: 'PT10M' }
            },
            {
              id: 'vid00000001',
              snippet: {
                title: 'Capítulo 1',
                channelId: 'c2',
                channelTitle: 'Canal B',
                publishedAt: '2026-01-01T00:00:00Z'
              },
              contentDetails: { duration: 'PT10M' }
            }
          ]
        })
      )
    vi.stubGlobal('fetch', fetchMock)

    const playlist = await fetchPlaylist('PLmix', 'clave')

    expect(
      playlist.parts.find((part) => part.videoId === 'vid00000002')
    ).toMatchObject({
      channelId: 'c1',
      channelTitle: 'Canal A',
      channelUrl: expect.stringContaining('c1')
    })
    expect(
      playlist.parts.find((part) => part.videoId === 'vid00000001')
    ).toMatchObject({
      channelId: 'c2',
      channelTitle: 'Canal B',
      channelUrl: expect.stringContaining('c2')
    })
  })
})
