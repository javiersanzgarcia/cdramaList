import type { Series } from '@/features/series/types'
import { buildSnapshot, parseSnapshot, syncSignature } from '@/features/sync/services/drive'
import {
  DRIVE_LEGACY_SNAPSHOT_VERSION,
  DRIVE_SNAPSHOT_VERSION
} from '@/features/sync/services/constants'

function makeSeries(overrides: Partial<Series> = {}): Series {
  return {
    id: 's1',
    title: 'Serie de prueba',
    aliases: [],
    channelTitle: 'Canal',
    parts: [],
    watched: [],
    favorite: false,
    createdAt: 1,
    updatedAt: 1,
    ...overrides
  }
}

describe('syncSignature', () => {
  it('incluye la marca de actualización de favoritas', () => {
    const series = makeSeries()
    expect(syncSignature([series])).not.toBe(
      syncSignature([{ ...series, lastFavoritesRefreshAt: 1_234 }])
    )
  })

  it('incluye el canal de cada parte en la firma de sincronización', () => {
    const part = { videoId: 'a', title: 'Parte', addedAt: 1 }
    const series = makeSeries({ parts: [part] })

    expect(syncSignature([series])).not.toBe(
      syncSignature([
        {
          ...series,
          parts: [{ ...part, channelId: 'c2', channelTitle: 'Canal B' }]
        }
      ])
    )
  })

  it('incluye la marca de superfavorita en la firma de sincronización', () => {
    const series = makeSeries({ favorite: true })

    expect(syncSignature([series])).not.toBe(
      syncSignature([{ ...series, superFavorite: true }])
    )
  })
})

describe('snapshot integrity', () => {
  it('acepta una copia generada por la app', async () => {
    const payload = await buildSnapshot([makeSeries()], [])
    expect(payload.integrity?.algorithm).toBe('sha256')
    await expect(parseSnapshot(payload)).resolves.not.toBeNull()
  })

  it('rechaza una copia modificada o sin integridad', async () => {
    const payload = await buildSnapshot([makeSeries()], [])
    const tampered = {
      ...payload,
      series: [{ ...makeSeries(), title: 'Modificada' }]
    }
    await expect(parseSnapshot(tampered)).resolves.toBeNull()

    const { integrity: _integrity, ...withoutIntegrity } = payload
    await expect(parseSnapshot(withoutIntegrity)).resolves.toBeNull()
  })

  it('rechaza una versión de snapshot incompatible', async () => {
    const payload = await buildSnapshot([makeSeries()], [])
    await expect(
      parseSnapshot({ ...payload, version: DRIVE_SNAPSHOT_VERSION + 1 })
    ).resolves.toBeNull()
  })

  it('acepta un snapshot v4 con colecciones', async () => {
    const payload = await buildSnapshot([makeSeries()], [], [])
    await expect(parseSnapshot(payload)).resolves.not.toBeNull()
  })
})

describe('legacy snapshot', () => {
  it('acepta versiones antiguas sin firma para poder migrarlas', async () => {
    const payload = await buildSnapshot([makeSeries()], [])
    const legacy = {
      ...payload,
      version: DRIVE_LEGACY_SNAPSHOT_VERSION
    }
    delete legacy.integrity
    await expect(parseSnapshot(legacy)).resolves.not.toBeNull()
  })

  it('migra una copia v3 sin integridad a datos normalizados de v4', async () => {
    const payload = await buildSnapshot(
      [
        makeSeries({
          title: '  Serie migrada  ',
          aliases: [' Alias ', 'Alias', ''],
          parts: [
            {
              videoId: 'video',
              title: '',
              addedAt: Number.NaN
            }
          ]
        })
      ],
      []
    )
    const legacy = {
      ...payload,
      version: DRIVE_LEGACY_SNAPSHOT_VERSION
    }
    delete legacy.integrity

    const parsed = await parseSnapshot(legacy)

    expect(parsed?.series[0]?.title).toBe('Serie migrada')
    expect(parsed?.series[0]?.aliases).toEqual(['Alias'])
    expect(parsed?.series[0]?.parts[0]?.title).toBe('Vídeo de YouTube')
    expect(parsed?.series[0]?.parts[0]?.addedAt).toEqual(expect.any(Number))
  })
})
