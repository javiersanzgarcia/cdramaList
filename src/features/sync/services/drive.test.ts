import type { Series } from '@/features/series/types'
import { syncSignature } from '@/features/sync/services/drive'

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
