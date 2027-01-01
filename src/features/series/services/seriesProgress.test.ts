import { describe, expect, it } from 'vitest'

import { suggestPendingSeries } from '@/features/series/services/seriesProgress'

import type { Series } from '@/features/series/types'

function makeSeries(overrides: Partial<Series> = {}): Series {
  return {
    id: 's1',
    title: 'Serie de prueba',
    aliases: [],
    channelTitle: 'Canal',
    parts: [{ videoId: 'a', title: 'Parte 1', addedAt: 1 }],
    watched: [],
    favorite: false,
    createdAt: 1,
    updatedAt: 1,
    ...overrides
  }
}

describe('suggestPendingSeries', () => {
  it('prioriza series pendientes con varios capítulos sobre las de un solo capítulo', () => {
    const completed = makeSeries({
      id: 'completed',
      parts: [
        { videoId: 'c1', title: 'Parte 1', addedAt: 1 },
        { videoId: 'c2', title: 'Parte 2', addedAt: 2 }
      ],
      watched: ['c1', 'c2'],
      tagIds: ['romance', 'drama']
    })
    const singleChapter = makeSeries({
      id: 'single',
      parts: [{ videoId: 's1', title: 'Parte 1', addedAt: 3 }],
      tagIds: ['romance', 'drama'],
      updatedAt: 3
    })
    const multiChapter = makeSeries({
      id: 'multi',
      parts: [
        { videoId: 'm1', title: 'Parte 1', addedAt: 4 },
        { videoId: 'm2', title: 'Parte 2', addedAt: 5 }
      ],
      tagIds: ['romance'],
      updatedAt: 2
    })

    const suggestions = suggestPendingSeries([completed, singleChapter, multiChapter])

    expect(suggestions.map((item) => item.series.id)).toEqual(['multi', 'single'])
  })

  it('ordena las series con varios capítulos por afinidad de etiquetas', () => {
    const completed = makeSeries({
      id: 'completed',
      parts: [
        { videoId: 'c1', title: 'Parte 1', addedAt: 1 },
        { videoId: 'c2', title: 'Parte 2', addedAt: 2 }
      ],
      watched: ['c1', 'c2'],
      tagIds: ['romance', 'drama']
    })
    const multiOnlyRomance = makeSeries({
      id: 'romance',
      parts: [
        { videoId: 'r1', title: 'Parte 1', addedAt: 3 },
        { videoId: 'r2', title: 'Parte 2', addedAt: 4 }
      ],
      tagIds: ['romance']
    })
    const multiBothTags = makeSeries({
      id: 'both',
      parts: [
        { videoId: 'b1', title: 'Parte 1', addedAt: 5 },
        { videoId: 'b2', title: 'Parte 2', addedAt: 6 }
      ],
      tagIds: ['romance', 'drama']
    })

    const suggestions = suggestPendingSeries([
      completed,
      multiOnlyRomance,
      multiBothTags
    ])

    expect(suggestions.map((item) => item.series.id)).toEqual(['both', 'romance'])
  })
})
