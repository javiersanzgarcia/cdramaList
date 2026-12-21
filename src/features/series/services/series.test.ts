import type { Part, Series } from '@/features/series/types'
import { FAVORITES_REFRESH_COOLDOWN_MS } from '@/features/series/services/constants'
import { setYouTubeProxyUrl } from '@/features/discovery/services/constants'
import {
  applyPartDurations,
  collectSeriesChannels,
  combineSeries,
  continueWatching,
  filterSeries,
  findExistingSeries,
  mergeParts,
  normalizePlaybackPosition,
  normalizeSeries,
  pickPlaybackPosition,
  progressPercent,
  resolveSeriesForSave,
  selectFavoritesForRefresh,
  seriesStatus,
  cleanupUnavailableVideos,
  watchedCount
} from '@/features/series/services/series'

function makePart(videoId: string, overrides: Partial<Part> = {}): Part {
  return {
    videoId,
    title: `Parte ${videoId}`,
    addedAt: 1,
    ...overrides
  }
}

function makeSeries(overrides: Partial<Series> = {}): Series {
  return {
    id: 's1',
    title: 'Serie de prueba',
    aliases: [],
    channelTitle: 'Canal',
    parts: [makePart('a'), makePart('b')],
    watched: [],
    favorite: false,
    createdAt: 1,
    updatedAt: 1,
    ...overrides
  }
}

describe('series model', () => {
  beforeEach(() => {
    setYouTubeProxyUrl('')
  })

  it('detecta una serie existente por parte compartida', () => {
    const existing = makeSeries({ id: 'existing', parts: [makePart('shared')] })
    const draft = {
      title: 'Otra serie',
      channelTitle: 'Otro canal',
      parts: [makePart('shared')],
      source: 'manual' as const,
      warnings: [],
      selectedIds: ['shared']
    }

    expect(findExistingSeries([existing], draft)?.id).toBe('existing')
  })

  it('detecta una serie existente por canal y título', () => {
    const existing = makeSeries({
      id: 'existing',
      title: 'La princesa del reino',
      channelId: 'channel-1',
      channelTitle: 'Canal oficial'
    })
    const draft = {
      title: 'Princesa del reino',
      channelId: 'channel-1',
      channelTitle: 'Canal oficial',
      parts: [makePart('new-part')],
      source: 'playlist' as const,
      warnings: [],
      selectedIds: ['new-part']
    }

    expect(findExistingSeries([existing], draft)?.id).toBe('existing')
  })

  it('detecta duplicado por título exacto aunque no coincida el canal', () => {
    const existing = makeSeries({
      id: 'existing',
      title: 'Mi Drama Favorito',
      channelId: 'channel-1',
      channelTitle: 'Canal A'
    })
    const draft = {
      title: 'mi drama favorito',
      channelTitle: 'Canal B',
      parts: [makePart('nuevo-video')],
      source: 'manual' as const,
      warnings: [],
      selectedIds: ['nuevo-video']
    }

    expect(findExistingSeries([existing], draft)?.id).toBe('existing')
  })

  it('no marca como duplicada una serie borrada', () => {
    const existing = makeSeries({
      id: 'deleted',
      title: 'Mi Drama Favorito',
      deletedAt: Date.now(),
      parts: [makePart('shared')]
    })
    const draft = {
      title: 'Mi Drama Favorito',
      channelTitle: 'Canal',
      parts: [makePart('shared')],
      source: 'manual' as const,
      warnings: [],
      selectedIds: ['shared']
    }

    expect(findExistingSeries([existing], draft)).toBeUndefined()
  })

  it('bloquea guardar como nueva serie cuando ya existe una coincidencia', () => {
    const existing = makeSeries({
      id: 'existing',
      title: 'La princesa del reino',
      channelId: 'channel-1'
    })
    const draft = {
      title: 'La princesa del reino',
      channelId: 'channel-1',
      channelTitle: 'Canal oficial',
      parts: [makePart('new-part')],
      source: 'playlist' as const,
      warnings: [],
      selectedIds: ['new-part']
    }

    expect(resolveSeriesForSave([existing], draft, draft.title)?.id).toBe('existing')
    expect(
      resolveSeriesForSave([existing], { ...draft, allowDuplicate: true }, draft.title)
    ).toBeUndefined()
  })

  it('calcula partes vistas y progreso', () => {
    const series = makeSeries({ watched: ['a'] })
    expect(watchedCount(series)).toBe(1)
    expect(progressPercent(series)).toBe(50)
  })

  it('deduce el estado según progreso y prioridad de completada', () => {
    expect(seriesStatus(makeSeries())).toBe('planned')
    expect(seriesStatus(makeSeries({ watched: ['a'] }))).toBe('watching')
    expect(seriesStatus(makeSeries({ watched: ['a', 'b'] }))).toBe('completed')
    expect(seriesStatus(makeSeries({ watched: ['a', 'b'], status: 'watching' }))).toBe(
      'completed'
    )
  })

  it('normaliza posiciones de reproducción válidas y descarta inválidas', () => {
    expect(normalizePlaybackPosition({ seconds: 42.9, updatedAt: 100 })).toEqual({
      seconds: 42,
      updatedAt: 100
    })
    expect(normalizePlaybackPosition({ seconds: 0, updatedAt: 100 })).toBeUndefined()
    expect(normalizePlaybackPosition({ seconds: 10, updatedAt: -1 })).toBeUndefined()
    expect(normalizePlaybackPosition(null)).toBeUndefined()
  })

  it('elige la posición más reciente (o más avanzada si empatan)', () => {
    const older = { seconds: 50, updatedAt: 100 }
    const newer = { seconds: 20, updatedAt: 200 }
    const tieAhead = { seconds: 60, updatedAt: 100 }

    expect(pickPlaybackPosition(older, newer)).toEqual(newer)
    expect(pickPlaybackPosition(newer, older)).toEqual(newer)
    expect(pickPlaybackPosition(older, tieAhead)).toEqual(tieAhead)
    expect(pickPlaybackPosition(undefined, older)).toEqual(older)
  })

  it('selecciona favoritas por antigüedad, respetando cooldown y límite', () => {
    const now = 2_000_000_000
    const favorites = [
      makeSeries({ id: 'reciente', favorite: true, lastFavoritesRefreshAt: now - 1_000 }),
      makeSeries({
        id: 'antigua',
        favorite: true,
        lastFavoritesRefreshAt: now - FAVORITES_REFRESH_COOLDOWN_MS - 1
      }),
      makeSeries({ id: 'nunca', favorite: true }),
      makeSeries({ id: 'reciente-2', favorite: true, lastFavoritesRefreshAt: now - 10_000 }),
      makeSeries({ id: 'pendiente', favorite: true })
    ]

    const result = selectFavoritesForRefresh(favorites, now, 2)

    expect(result.selected.map((item) => item.id)).toEqual(['nunca', 'pendiente'])
    expect(result.skipped).toBe(2)
    expect(result.remaining).toBe(1)
  })

  it('revisa siempre las superfavoritas aunque tengan la marca reciente', () => {
    const now = 2_000_000_000
    const favorites = [
      makeSeries({
        id: 'super',
        favorite: true,
        superFavorite: true,
        lastFavoritesRefreshAt: now - 1_000
      }),
      makeSeries({
        id: 'normal-reciente',
        favorite: true,
        lastFavoritesRefreshAt: now - 2_000
      }),
      makeSeries({ id: 'normal-pendiente', favorite: true })
    ]

    const result = selectFavoritesForRefresh(favorites, now, 1)

    expect(result.selected.map((item) => item.id)).toEqual(['super', 'normal-pendiente'])
    expect(result.skipped).toBe(1)
    expect(result.remaining).toBe(0)
  })

  it('filtra solo las superfavoritas de «Mi lista»', () => {
    const series = [
      makeSeries({ id: 'super', favorite: true, superFavorite: true }),
      makeSeries({ id: 'favorita', favorite: true }),
      makeSeries({ id: 'normal' }),
      makeSeries({ id: 'huerfana', favorite: false, superFavorite: true })
    ]

    expect(filterSeries(series, '', 'superfavorites').map((item) => item.id)).toEqual([
      'super'
    ])
    expect(filterSeries(series, '', 'favorites').map((item) => item.id)).toEqual([
      'super',
      'favorita'
    ])
    expect(filterSeries(series, '', 'all')).toHaveLength(4)
  })

  it('solo considera superfavorita si la serie sigue siendo favorita', () => {
    expect(
      normalizeSeries(makeSeries({ favorite: true, superFavorite: true })).superFavorite
    ).toBe(true)
    expect(
      normalizeSeries(makeSeries({ favorite: false, superFavorite: true })).superFavorite
    ).toBe(false)
    expect(
      combineSeries(
        makeSeries({ favorite: true, superFavorite: true, updatedAt: 2 }),
        makeSeries({ favorite: true, updatedAt: 1 })
      ).superFavorite
    ).toBe(true)
  })

  it('no pierde una superfavorita si solo cambió el otro dispositivo', () => {
    const base = makeSeries({ favorite: true, superFavorite: false, updatedAt: 1 })
    const local = makeSeries({ favorite: true, superFavorite: true, updatedAt: 2 })
    const incoming = makeSeries({ favorite: true, superFavorite: false, updatedAt: 1 })

    expect(combineSeries(local, incoming, base).superFavorite).toBe(true)
  })

  it('permite conservar una eliminación de superfavorita realizada en un lado', () => {
    const base = makeSeries({ favorite: true, superFavorite: true, updatedAt: 1 })
    const local = makeSeries({ favorite: true, superFavorite: true, updatedAt: 2 })
    const incoming = makeSeries({ favorite: true, superFavorite: false, updatedAt: 3 })

    expect(combineSeries(local, incoming, base).superFavorite).toBe(false)
  })

  it('conserva la marca del lote de favoritas al normalizar y sincronizar', () => {
    const markedAt = 987_654
    const local = makeSeries({ lastFavoritesRefreshAt: markedAt, updatedAt: 10 })
    const incoming = makeSeries({ updatedAt: 20 })

    expect(normalizeSeries(local).lastFavoritesRefreshAt).toBe(markedAt)
    expect(combineSeries(local, incoming).lastFavoritesRefreshAt).toBe(markedAt)
    expect(combineSeries(incoming, local).lastFavoritesRefreshAt).toBe(markedAt)
  })

  it('normaliza el canal de cada parte sin tocar el canal principal', () => {
    const normalized = normalizeSeries(
      makeSeries({
        channelTitle: 'Canal principal',
        parts: [
          makePart('a', {
            channelId: ' c1 ',
            channelTitle: ' Canal A ',
            channelUrl: ' https://youtube.com/@canal-a '
          }),
          makePart('b')
        ]
      })
    )

    expect(normalized.channelTitle).toBe('Canal principal')
    expect(normalized.parts.find((part) => part.videoId === 'a')).toMatchObject({
      channelId: 'c1',
      channelTitle: 'Canal A',
      channelUrl: 'https://youtube.com/@canal-a'
    })
    expect(normalized.parts.find((part) => part.videoId === 'b')?.channelTitle).toBeUndefined()
  })

  it('conserva el canal de una parte al combinarla con una copia sin canal', () => {
    const existing = makePart('a', {
      channelId: 'c1',
      channelTitle: 'Canal A',
      channelUrl: 'https://youtube.com/@canal-a'
    })
    const incoming = makePart('a', { title: 'Título nuevo' })

    expect(mergeParts([existing], [incoming])).toEqual([
      {
        ...existing,
        title: 'Título nuevo'
      }
    ])
    expect(
      mergeParts([existing], [{ ...incoming, channelId: 'c2', channelTitle: 'Canal B' }])[0]
    ).toMatchObject({ channelId: 'c2', channelTitle: 'Canal B' })
  })

  it('rellena duración, descripción y canal sin pisar los datos existentes', () => {
    const series = makeSeries({
      parts: [makePart('a', { durationSeconds: 60, channelTitle: 'Canal A' }), makePart('b')]
    })

    const updated = applyPartDurations(
      series,
      new Map([
        [
          'a',
          {
            durationSeconds: 90,
            description: 'Descripción A',
            channelId: 'c2',
            channelTitle: 'Canal B',
            channelUrl: 'https://youtube.com/@canal-b'
          }
        ],
        [
          'b',
          {
            durationSeconds: 120,
            channelId: 'c3',
            channelTitle: 'Canal C',
            channelUrl: 'https://youtube.com/@canal-c'
          }
        ]
      ])
    )

    expect(updated.parts.find((part) => part.videoId === 'a')).toMatchObject({
      durationSeconds: 60,
      description: 'Descripción A',
      channelId: 'c2',
      channelTitle: 'Canal A',
      channelUrl: 'https://youtube.com/@canal-b'
    })
    expect(updated.parts.find((part) => part.videoId === 'b')).toMatchObject({
      durationSeconds: 120,
      channelId: 'c3',
      channelTitle: 'Canal C',
      channelUrl: 'https://youtube.com/@canal-c'
    })
  })

  it('agrupa los canales de las partes y ordena por número de capítulos', () => {
    const channels = collectSeriesChannels(
      makeSeries({
        channelTitle: 'Canal principal',
        parts: [
          makePart('a', {
            channelId: 'c1',
            channelTitle: 'Canal A',
            channelUrl: 'https://youtube.com/@canal-a'
          }),
          makePart('b', {
            channelId: 'c1',
            channelTitle: 'Canal A',
            channelUrl: 'https://youtube.com/@canal-a'
          }),
          makePart('c', { channelId: 'c2', channelTitle: 'Canal B' })
        ]
      })
    )

    expect(channels).toEqual([
      {
        channelId: 'c1',
        channelTitle: 'Canal A',
        channelUrl: 'https://youtube.com/@canal-a',
        parts: 2
      },
      {
        channelId: 'c2',
        channelTitle: 'Canal B',
        channelUrl: expect.stringContaining('c2'),
        parts: 1
      }
    ])
  })

  it('usa el canal principal cuando las partes antiguas no guardan canal', () => {
    const channels = collectSeriesChannels(
      makeSeries({
        channelId: 'principal',
        channelTitle: 'Canal principal',
        channelUrl: 'https://youtube.com/@principal'
      })
    )

    expect(channels).toEqual([
      {
        channelId: 'principal',
        channelTitle: 'Canal principal',
        channelUrl: 'https://youtube.com/@principal',
        parts: 2
      }
    ])
  })

  it('marca como eliminada una serie cuando todos sus vídeos ya no existen', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [] })
    } as Response)

    const series = makeSeries({
      parts: [makePart('abcdefghijk'), makePart('bcdefghijkl')]
    })
    const result = await cleanupUnavailableVideos([series], 'clave')

    expect(result.removedIds).toEqual(['s1'])
    expect(result.series[0]?.deletedAt).toEqual(expect.any(Number))
    expect(result.series[0]?.updatedAt).toEqual(result.series[0]?.deletedAt)
    expect(fetchMock).toHaveBeenCalled()
    fetchMock.mockRestore()
  })

  it('elimina la serie sin capítulos aunque esté completada o en curso', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')

    const completed = makeSeries({ parts: [], status: 'completed' })
    const watching = makeSeries({ id: 's2', parts: [], status: 'watching' })
    const result = await cleanupUnavailableVideos([completed, watching], 'clave')

    expect(result.removedIds).toEqual(['s1', 's2'])
    expect(result.series[0]?.deletedAt).toEqual(expect.any(Number))
    expect(result.series[1]?.deletedAt).toEqual(expect.any(Number))
    expect(fetchMock).not.toHaveBeenCalled()
    fetchMock.mockRestore()
  })

  it('no elimina la serie si queda algún vídeo disponible', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('googleapis.com')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 'abcdefghijk',
                status: {
                  embeddable: true,
                  privacyStatus: 'public',
                  uploadStatus: 'processed'
                }
              }
            ]
          })
        } as Response
      }
      return { ok: true, status: 200, json: async () => ({ items: [] }) } as Response
    })

    const original = makeSeries({
      parts: [makePart('abcdefghijk'), makePart('bcdefghijkl')]
    })
    const result = await cleanupUnavailableVideos([original], 'clave')

    expect(result.removedIds).toEqual([])
    expect(result.series[0]?.deletedAt).toBeUndefined()
    expect(result.series[0]?.parts[0]?.unavailable).toBeUndefined()
    expect(result.series[0]?.parts[1]?.unavailable).toBe(true)
    expect(result.markedParts).toBe(1)
    fetchMock.mockRestore()
  })

  it('no elimina series cuando la comprobación no puede confirmar la baja', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))

    const original = makeSeries({
      parts: [makePart('abcdefghijk'), makePart('bcdefghijkl')]
    })
    const result = await cleanupUnavailableVideos([original], 'clave')

    expect(result.removedIds).toEqual([])
    expect(result.series[0]).toBe(original)
    expect(original.deletedAt).toBeUndefined()
    fetchMock.mockRestore()
  })

  it('ordena Seguir viendo por la última reproducción real', () => {
    const older = makeSeries({
      id: 'older',
      watched: ['a'],
      lastOpenedAt: 100,
      lastWatchedAt: 100,
      updatedAt: 100
    })
    const newer = makeSeries({
      id: 'newer',
      watched: ['a'],
      lastOpenedAt: 50,
      lastWatchedAt: 200,
      updatedAt: 50
    })
    const planned = makeSeries({ id: 'planned', watched: [], lastWatchedAt: 999 })

    expect(continueWatching([older, newer, planned]).map((series) => series.id)).toEqual([
      'newer',
      'older'
    ])
  })

  it('marca como no disponibles solo las partes eliminadas cuando quedan otras', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('googleapis.com')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 'abcdefghijk',
                status: {
                  embeddable: true,
                  privacyStatus: 'public',
                  uploadStatus: 'processed'
                }
              }
            ]
          })
        } as Response
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ items: [] })
      } as Response
    })

    const original = makeSeries({
      parts: [makePart('abcdefghijk'), makePart('bcdefghijkl')]
    })
    const result = await cleanupUnavailableVideos([original], 'clave')

    expect(result.removedIds).toEqual([])
    expect(result.markedParts).toBe(1)
    expect(result.series[0]?.deletedAt).toBeUndefined()
    expect(result.series[0]?.parts[0]?.unavailable).toBeUndefined()
    expect(result.series[0]?.parts[1]?.unavailable).toBe(true)
    fetchMock.mockRestore()
  })
})
