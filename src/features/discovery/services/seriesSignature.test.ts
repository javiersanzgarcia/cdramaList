import { describe, expect, it } from 'vitest'
import {
  extractEmojiSignature,
  extractVideoIdsFromText,
  hasSharedEmoji
} from '@/features/discovery/services/seriesSignature'

describe('seriesSignature', () => {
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

  it('detecta emojis compartidos ignorando variantes de presentación', () => {
    const signature = extractEmojiSignature([
      'Las plantas me hablaban 🌱',
      '【Season2】 Ellos comían corteza 🌱'
    ])

    expect(signature).toEqual(['🌱'])
    expect(hasSharedEmoji(signature, ['Otro capítulo 🌱️'])).toBe(true)
    expect(hasSharedEmoji(signature, ['Otro capítulo 🎬'])).toBe(false)
    expect(hasSharedEmoji([], ['Otro capítulo 🌱'])).toBe(false)
  })
})
