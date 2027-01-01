import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  YouTubeError,
  fetchJson,
  fetchTopComment,
  fetchVideoMeta,
  getVideoAvailability,
  parseYouTubeUrl,
  searchYouTubeVideos
} from '@/features/discovery/services/youtubeApi'
import {
  getYouTubeProxyUrl,
  setYouTubeProxyUrl
} from '@/features/discovery/services/constants'

describe('parseYouTubeUrl', () => {
  it('reconoce vídeos, listas y canales', () => {
    expect(parseYouTubeUrl('https://www.youtube.com/watch?v=abcdefghijk')).toEqual({
      videoId: 'abcdefghijk',
      playlistId: undefined,
      channelId: undefined,
      channelHandle: undefined,
      channelUser: undefined
    })
    expect(parseYouTubeUrl('https://www.youtube.com/playlist?list=PL1234567890')).toEqual({
      videoId: undefined,
      playlistId: 'PL1234567890',
      channelId: undefined,
      channelHandle: undefined,
      channelUser: undefined
    })
    expect(
      parseYouTubeUrl('https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv')
    ).toEqual({
      videoId: undefined,
      playlistId: undefined,
      channelId: 'UCabcdefghijklmnopqrstuv',
      channelHandle: undefined,
      channelUser: undefined
    })
    expect(parseYouTubeUrl('https://www.youtube.com/@MiCanal')).toEqual({
      videoId: undefined,
      playlistId: undefined,
      channelId: undefined,
      channelHandle: 'MiCanal',
      channelUser: undefined
    })
  })
})

describe('fetchJson', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    setYouTubeProxyUrl('')
    window.localStorage.clear()
  })

  it('reconoce el agotamiento diario de la cuota de búsquedas', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              message:
                "Quota exceeded for quota metric 'Search Queries' and limit 'Search Queries per day'",
              errors: [{ reason: 'rateLimitExceeded' }]
            }
          }),
          { status: 429 }
        )
      )
    )

    try {
      await fetchJson('search', { q: 'drama' }, 'clave')
      throw new Error('Debería haber lanzado un error')
    } catch (cause) {
      expect(cause).toBeInstanceOf(YouTubeError)
      expect((cause as YouTubeError).reason).toBe('quotaExceeded')
      expect((cause as Error).message).toContain('cuota diaria de búsquedas')
    }
  })

  it('reintenta ante un límite temporal de peticiones del proxy', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Demasiadas peticiones.' }), {
          status: 429,
          headers: { 'Retry-After': '1' }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [{ id: 'abc' }] }), { status: 200 })
      )
    vi.stubGlobal('fetch', fetchMock)
    setYouTubeProxyUrl('https://proxy.test/')

    const data = await fetchJson<{ items: { id: string }[] }>(
      'videos',
      { part: 'snippet', id: 'abc' },
      'clave'
    )

    expect(data.items[0].id).toBe('abc')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('muestra el mensaje de error del proxy en respuestas no válidas', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'Petición no válida.' }), { status: 400 })
      )
    )
    setYouTubeProxyUrl('https://proxy.test/')

    await expect(fetchJson('commentThreads', { part: 'snippet' }, 'clave')).rejects.toThrow(
      'Petición no válida.'
    )
  })

  it('lee el comentario principal y lo cachea', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [
            {
              snippet: {
                topLevelComment: {
                  snippet: { textOriginal: 'Temporada 2: https://youtu.be/sTLDCURbU98' }
                }
              }
            }
          ]
        }),
        { status: 200 }
      )
    )
    vi.stubGlobal('fetch', fetchMock)

    const comment = await fetchTopComment('Yo8HkbDRy4U', 'clave')
    expect(comment).toBe('Temporada 2: https://youtu.be/sTLDCURbU98')
    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.pathname).toContain('/commentThreads')
    expect(url.searchParams.get('videoId')).toBe('Yo8HkbDRy4U')
    expect(url.searchParams.get('order')).toBe('relevance')

    await fetchTopComment('Yo8HkbDRy4U', 'clave')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('pide hl=es a la API de YouTube', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await fetchJson('videos', { part: 'snippet', id: 'abc' }, 'clave')

    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.searchParams.get('hl')).toBe('es')
    expect(url.searchParams.get('key')).toBe('clave')
  })

  it('indica el Worker cuando falla una clave configurada en el proxy', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              message: 'Permission denied on the service.',
              errors: [{ reason: 'forbidden' }]
            }
          }),
          { status: 403 }
        )
      )
    )
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    setYouTubeProxyUrl('https://proxy.test/')

    try {
      await fetchJson('videos', { id: 'abc' }, 'clave-local')
      throw new Error('Debería haber lanzado un error')
    } catch (cause) {
      expect((cause as YouTubeError).message).toContain('Worker')
      expect((cause as YouTubeError).message).not.toContain('Ajustes')
      const diagnostics = Object.values(window.localStorage)
        .map((value) => JSON.parse(value) as unknown[])
        .flat()
      expect(diagnostics).toContainEqual(
        expect.objectContaining({
          source: 'youtube',
          code: 'forbidden',
          httpStatus: 403,
          proxyConfigured: true,
          message: expect.stringContaining('Permission denied on the service.')
        })
      )
    }
  })

  it('explica cuando la API no está habilitada', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              message: 'The request is not authorized.',
              errors: [{ reason: 'accessNotConfigured' }]
            }
          }),
          { status: 403 }
        )
      )
    )
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    try {
      await fetchJson('videos', { id: 'abc' }, 'clave')
      throw new Error('Debería haber lanzado un error')
    } catch (cause) {
      expect((cause as YouTubeError).message).toContain('no está habilitada')
      expect((cause as YouTubeError).reason).toBe('accessNotConfigured')
    }
  })

  it('distingue una clave inválida de una clave restringida por dominio', async () => {
    const invalidKeyFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { message: 'API key not valid', errors: [{ reason: 'keyInvalid' }] }
        }),
        { status: 400 }
      )
    )
    vi.stubGlobal('fetch', invalidKeyFetch)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await expect(fetchJson('videos', { id: 'abc' }, 'clave')).rejects.toThrow(
      expect.objectContaining({ message: expect.stringContaining('Ajustes') })
    )

    invalidKeyFetch.mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            message: 'The request came from a referrer not allowed.',
            errors: [{ reason: 'ipRefererBlocked' }]
          }
        }),
        { status: 400 }
      )
    )

    await expect(fetchJson('videos', { id: 'abc' }, 'clave')).rejects.toThrow(
      expect.objectContaining({ message: expect.stringContaining('dominio o IP') })
    )
  })

  it('muestra el detalle de YouTube cuando el motivo es desconocido', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              message: 'Parámetro part no reconocido',
              errors: [{ reason: 'badRequest' }]
            }
          }),
          { status: 400 }
        )
      )
    )
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await expect(fetchJson('videos', { part: 'x' }, 'clave')).rejects.toThrow(
      expect.objectContaining({
        message: expect.stringContaining('Parámetro part no reconocido')
      })
    )
  })

  it('reutiliza la caché de sesión en videos.list sin repetir la petición', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await fetchJson('videos', { part: 'snippet', id: 'abc' }, 'clave')
    await fetchJson('videos', { part: 'snippet', id: 'abc' }, 'clave')

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('envía la consulta al proxy sin exponer la clave cuando está configurado', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    setYouTubeProxyUrl('https://proxy.test/')

    await fetchJson('search', { part: 'snippet', q: 'drama' }, 'clave-local')

    expect(getYouTubeProxyUrl()).toBe('https://proxy.test/')
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://proxy.test/')
    expect(init.method).toBe('POST')
    const body = JSON.parse(init.body)
    expect(body.endpoint).toBe('search')
    expect(body.params.hl).toBe('es')
    expect(JSON.stringify(body)).not.toContain('clave-local')
  })
})

describe('fetchVideoMeta', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('usa el título localizado en español y conserva el original', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            items: [
              {
                id: 'Id7vk_f7yeI',
                snippet: {
                  title: '【시즌 4】5인 특수부대가 함께 과거로!',
                  localized: {
                    title: '5 soldados modernos viajan al pasado, crean una base'
                  },
                  channelId: 'canal',
                  channelTitle: '짜릿한 남성향 드라마',
                  publishedAt: '2026-01-01T00:00:00Z',
                  description: 'Descripción en coreano',
                  defaultLanguage: 'ko'
                }
              }
            ]
          }),
          { status: 200 }
        )
      )
    )

    const video = await fetchVideoMeta('Id7vk_f7yeI', 'clave')

    expect(video.title).toBe('5 soldados modernos viajan al pasado, crean una base')
    expect(video.originalTitle).toBe('【시즌 4】5인 특수부대가 함께 과거로!')
    expect(video.description).toBe('Descripción en coreano')
  })

  it('no inventa un título original si no hay localización', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            items: [
              {
                id: 'abc',
                snippet: {
                  title: 'Título en español',
                  localized: { title: '' },
                  channelId: 'canal',
                  channelTitle: 'Canal',
                  publishedAt: '2026-01-01T00:00:00Z'
                }
              }
            ]
          }),
          { status: 200 }
        )
      )
    )

    const video = await fetchVideoMeta('abc', 'clave')

    expect(video.title).toBe('Título en español')
    expect(video.originalTitle).toBeUndefined()
  })
})

describe('getVideoAvailability', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('marca como no disponible cuando videos.list omite el vídeo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        })
      )
    )

    const result = await getVideoAvailability(['dQw4w9WgXcQ'], 'clave')

    expect(result.get('dQw4w9WgXcQ')).toBe('unavailable')
  })

  it('usa videos.list aunque oembed responda con metadatos', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ title: 'Metadatos de respaldo' }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        })
      )

    vi.stubGlobal('fetch', fetchMock)

    const result = await getVideoAvailability(['dQw4w9WgXcQ'], 'clave')

    expect(result.get('dQw4w9WgXcQ')).toBe('unavailable')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('deja como desconocido un vídeo si el fallback responde 403', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { errors: [{ reason: 'forbidden' }] } }), {
          status: 403
        })
      )
      .mockResolvedValue(new Response('', { status: 403 }))
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const result = await getVideoAvailability(['dQw4w9WgXcQ'], 'clave')

    expect(result.get('dQw4w9WgXcQ')).toBe('unknown')
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})

describe('searchYouTubeVideos', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('corrige el título coreano de search.list con el localizado de videos.list', async () => {
    const originalTitle =
      '【시즌 1】남들은 혼자 타임슬립하지만,이들은 특수부대 5인조!현대 전술과 무기로 나라를 구하고 멸망을 뒤집는다!#ai#drama'
    const localizedTitle =
      'Otros viajan solos en el tiempo,¡pero 5 soldados modernos se unen para salvar la nación!'

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: { videoId: 'diDQTMPvh88' },
                snippet: {
                  title: originalTitle,
                  channelId: 'canal',
                  channelTitle: 'Canal',
                  publishedAt: '2026-01-01T00:00:00Z'
                }
              }
            ]
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: 'diDQTMPvh88',
                snippet: {
                  title: originalTitle,
                  localized: { title: localizedTitle },
                  channelId: 'canal',
                  channelTitle: 'Canal',
                  publishedAt: '2026-01-01T00:00:00Z'
                },
                contentDetails: { duration: 'PT10M' }
              }
            ]
          }),
          { status: 200 }
        )
      )
    vi.stubGlobal('fetch', fetchMock)

    const videos = await searchYouTubeVideos('5 soldados modernos', 'clave')

    expect(videos).toHaveLength(1)
    expect(videos[0].title).toBe(localizedTitle)
    expect(videos[0].originalTitle).toBe(originalTitle)
    expect(videos[0].durationSeconds).toBe(600)
  })
})
