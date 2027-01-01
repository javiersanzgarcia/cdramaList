import { describe, expect, it } from 'vitest'

import {
  extractVideoIdsFromText,
  hasSeasonMarker
} from '@/features/discovery/services/seriesSignals'

describe('seriesSignals', () => {
  it('extrae identificadores de enlaces youtu.be y youtube.com', () => {
    const text =
      'Temporada 1: https://youtu.be/Yo8HkbDRy4U?si=abc ' +
      'Temporada 2: https://www.youtube.com/watch?v=sTLDCURbU98&t=12s ' +
      'Extra: https://youtube.com/shorts/abcdefghijk ' +
      'y https://youtu.be/invalido'

    expect(extractVideoIdsFromText(text)).toEqual([
      'Yo8HkbDRy4U',
      'sTLDCURbU98',
      'abcdefghijk'
    ])
  })

  it('reconoce marcadores de temporada en distintos idiomas y formatos', () => {
    expect(hasSeasonMarker('【Season2】 Ellos comían corteza')).toBe(true)
    expect(hasSeasonMarker('Temporada 3: el regreso')).toBe(true)
    expect(hasSeasonMarker('第2季 新的故事')).toBe(true)
    expect(hasSeasonMarker('Las plantas me hablaban 🌱')).toBe(false)
  })
})
