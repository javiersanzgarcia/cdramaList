import { reorderPartsByIds } from '@/features/series/services/parts'
import { appendHistory, createHistoryEntry } from '@/features/series/services/history'
import { parseExternalLinks } from '@/features/discovery/services/externalImport'
import { buildShareableSeries } from '@/features/series/services/shareSeries'

import type { Series } from '@/features/series/types'

function makeSeries(): Series {
  return {
    id: 'series',
    title: 'Serie privada',
    aliases: [],
    channelTitle: 'Canal',
    parts: [
      {
        videoId: 'a',
        title: 'Parte 1',
        addedAt: 1,
        partNumber: 1
      },
      {
        videoId: 'b',
        title: 'Parte 2',
        addedAt: 2,
        partNumber: 2
      }
    ],
    watched: ['a'],
    favorite: true,
    rating: 5,
    note: 'Nota personal',
    createdAt: 1,
    updatedAt: 2
  }
}

describe('remaining feature services', () => {
  it('reordena partes y recalcula sus posiciones', () => {
    const series = makeSeries()
    const reordered = reorderPartsByIds(series.parts, ['b', 'a'])

    expect(reordered.map((part) => part.videoId)).toEqual(['b', 'a'])
    expect(reordered.map((part) => part.partNumber)).toEqual([1, 2])
  })

  it('limita el historial a los cambios recientes', () => {
    const entry = createHistoryEntry('series', 'Serie', 'moved', 'Reordenada', 10)
    const history = appendHistory(
      Array.from({ length: 100 }, (_, index) => ({
        ...entry,
        id: String(index)
      })),
      entry
    )

    expect(history).toHaveLength(100)
    expect(history[0]?.id).toBe(entry.id)
  })

  it('extrae enlaces únicos de texto externo', () => {
    expect(
      parseExternalLinks(
        'https://youtube.com/watch?v=one\nhttps://youtube.com/watch?v=two, https://youtube.com/watch?v=one'
      )
    ).toEqual(['https://youtube.com/watch?v=one', 'https://youtube.com/watch?v=two'])
  })

  it('compartir excluye progreso, valoración y notas personales', () => {
    const shared = buildShareableSeries(makeSeries())

    expect(shared).not.toHaveProperty('watched')
    expect(shared).not.toHaveProperty('rating')
    expect(shared).not.toHaveProperty('note')
    expect(shared.parts).toEqual([
      expect.objectContaining({ videoId: 'a' }),
      expect.objectContaining({ videoId: 'b' })
    ])
  })
})
