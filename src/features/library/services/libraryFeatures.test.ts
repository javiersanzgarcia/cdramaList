import { filterSeriesAdvanced, seriesStatus } from '@/features/series/services/series'
import { calculateLibraryStatistics } from '@/features/library/services/statistics'
import { upcomingEpisodes } from '@/features/library/services/upcomingEpisodes'
import {
  mergeCollections,
  normalizeCollections
} from '@/features/library/services/collections'
import { recommendSimilarSeries } from '@/features/series/services/seriesRecommendations'

import type { Series } from '@/features/series/types'
import type { SeriesCollection } from '@/features/library/types'

function makeSeries(id: string, overrides: Partial<Series> = {}): Series {
  return {
    id,
    title: `Serie ${id}`,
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

describe('library features', () => {
  it('filtra por canal, país, año, duración y valoración', () => {
    const series = makeSeries('match', {
      channelTitle: 'Canal oficial',
      originCountry: 'KR',
      rating: 5,
      parts: [
        {
          videoId: 'video',
          title: 'Parte',
          addedAt: 1,
          publishedAt: '2024-04-10T00:00:00Z',
          durationSeconds: 3600
        }
      ]
    })

    expect(
      filterSeriesAdvanced([series], '', 'all', {
        channel: 'oficial',
        country: 'KR',
        yearFrom: '2024',
        yearTo: '2024',
        minDuration: '1800',
        maxDuration: '7200',
        rating: '5'
      })
    ).toEqual([series])
  })

  it('combina colecciones y conserva las series de ambos lados', () => {
    const local: SeriesCollection = {
      id: 'collection',
      name: 'Favoritas',
      seriesIds: ['s1'],
      createdAt: 1,
      updatedAt: 2
    }
    const remote: SeriesCollection = {
      id: 'collection',
      name: 'Favoritas',
      seriesIds: ['s2'],
      createdAt: 1,
      updatedAt: 3
    }

    expect(mergeCollections([local], [remote], [local])[0]?.seriesIds).toEqual(['s1', 's2'])
    expect(
      normalizeCollections([{ ...local, seriesIds: ['s1', 's1', 42] }])[0]?.seriesIds
    ).toEqual(['s1'])
  })

  it('calcula estadísticas personales', () => {
    const series = makeSeries('completed', {
      favorite: true,
      originCountry: 'KR',
      rating: 4,
      parts: [
        {
          videoId: 'video',
          title: 'Parte',
          addedAt: 1,
          durationSeconds: 3600
        }
      ],
      watched: ['video']
    })

    expect(seriesStatus(series)).toBe('completed')
    expect(calculateLibraryStatistics([series])).toMatchObject({
      seriesCount: 1,
      completedSeries: 1,
      watchedParts: 1,
      watchedSeconds: 3600,
      favoriteSeries: 1,
      countries: 1,
      averageRating: 4
    })
  })

  it('ordena los próximos capítulos por fecha', () => {
    const series = makeSeries('future', {
      parts: [
        {
          videoId: 'later',
          title: 'Después',
          addedAt: 1,
          publishedAt: '2030-02-01T00:00:00Z'
        },
        {
          videoId: 'soon',
          title: 'Pronto',
          addedAt: 1,
          publishedAt: '2030-01-01T00:00:00Z'
        }
      ]
    })

    expect(
      upcomingEpisodes([series], new Date('2029-01-01T00:00:00Z').getTime()).map(
        (episode) => episode.part.videoId
      )
    ).toEqual(['soon', 'later'])
  })

  it('recomienda series con fingerprints y etiquetas comunes', () => {
    const target = makeSeries('target', {
      tagIds: ['romance'],
      originCountry: 'KR',
      semanticFingerprint: {
        genres: ['romance'],
        tropes: ['historical'],
        roles: [],
        settings: [],
        plotElements: []
      }
    })
    const similar = makeSeries('similar', {
      tagIds: ['romance'],
      originCountry: 'KR',
      semanticFingerprint: {
        genres: ['romance'],
        tropes: ['historical'],
        roles: [],
        settings: [],
        plotElements: []
      }
    })
    const unrelated = makeSeries('unrelated')

    expect(recommendSimilarSeries([target, similar, unrelated], target)).toEqual([similar])
  })
})
