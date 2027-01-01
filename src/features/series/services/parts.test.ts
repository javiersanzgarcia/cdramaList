import { describe, expect, it } from 'vitest'

import {
  detectPart,
  detectPartFromTitles,
  stripPartMarkers
} from '@/features/series/services/parts'

describe('detectPart', () => {
  it('reconoce el número de capítulo en títulos chinos con 第N季', () => {
    expect(
      detectPart('🔥[持械入宋第5季首发]5人特战小队穿越古代乱世，一路踏平整个敌军军营！')
        .partNumber
    ).toBe(5)
    expect(
      detectPart('🔥[持械入宋第10季首发]5人特战小队穿越古代乱世，靠着现代武器敌军直接不战而降')
        .partNumber
    ).toBe(10)
  })

  it('sigue reconociendo 第N集 y los marcadores en español', () => {
    expect(detectPart('第3集 穿越古代').partNumber).toBe(3)
    expect(detectPart('Temporada 1: 5 comandos modernos').partNumber).toBe(1)
  })
})

describe('detectPartFromTitles', () => {
  it('prefiere el título original cuando la traducción pierde el capítulo', () => {
    const info = detectPartFromTitles(
      '🔥[持械入宋第5季首发]5人特战小队穿越古代乱世',
      '¡5 Soldados Viajan al Pasado! ¡Arrasan el Campamento Enemigo!'
    )

    expect(info.partNumber).toBe(5)
  })

  it('usa el título traducido si el original no trae número', () => {
    expect(
      detectPartFromTitles(undefined, 'Temporada 1: ¡5 Comandos Modernos el Pasado!')
        .partNumber
    ).toBe(1)
  })

  it('conserva la marca de final aunque venga en otro título', () => {
    const info = detectPartFromTitles('第2季首发', 'Gran final')

    expect(info.partNumber).toBe(2)
    expect(info.isFinal).toBe(true)
  })
})

describe('stripPartMarkers', () => {
  it('quita 第N季 al construir consultas de búsqueda', () => {
    const cleaned = stripPartMarkers('🔥[持械入宋第5季首发]5人特战小队穿越古代乱世')

    expect(cleaned).not.toContain('第5季')
    expect(cleaned).toContain('持械入宋')
  })
})
