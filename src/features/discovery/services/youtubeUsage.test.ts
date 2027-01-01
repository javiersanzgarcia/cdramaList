import { beforeEach, describe, expect, it } from 'vitest'

import {
  getYouTubeUsage,
  localDay,
  mergeYouTubeUsage,
  normalizeYouTubeUsage,
  recordYouTubeRequest,
  setYouTubeUsage,
  subscribeYouTubeUsage
} from '@/features/discovery/services/youtubeUsage'

describe('youtubeUsage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('acumula peticiones del día y avisa a los suscriptores', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeYouTubeUsage(listener)

    recordYouTubeRequest()
    recordYouTubeRequest()

    expect(getYouTubeUsage().count).toBe(2)
    expect(listener).toHaveBeenCalledTimes(2)
    unsubscribe()
  })

  it('combina el contador de varios dispositivos tomando el máximo del mismo día', () => {
    const local = { day: '2026-12-26', count: 120, lastRequestAt: 100 }
    const remote = { day: '2026-12-26', count: 340, lastRequestAt: 200 }

    expect(mergeYouTubeUsage(local, remote)).toEqual(remote)
    expect(mergeYouTubeUsage(remote, local)).toEqual(remote)
  })

  it('prioriza el día más reciente', () => {
    const older = { day: '2026-12-25', count: 9_000 }
    const today = { day: '2026-12-26', count: 12 }

    expect(mergeYouTubeUsage(older, today)).toEqual(today)
    expect(mergeYouTubeUsage(today, older)).toEqual(today)
  })

  it('normaliza valores inválidos', () => {
    expect(normalizeYouTubeUsage({ day: '2026-12-26', count: -5 })).toEqual({
      day: '2026-12-26',
      count: 0,
      lastRequestAt: undefined
    })
    expect(normalizeYouTubeUsage({ day: 'no-fecha', count: 10 })).toBeUndefined()
    expect(normalizeYouTubeUsage(null)).toBeUndefined()
  })

  it('permite adoptar el contador compartido', () => {
    setYouTubeUsage({ day: localDay(), count: 512, lastRequestAt: 50 })

    expect(getYouTubeUsage().count).toBe(512)
    expect(recordYouTubeRequest().count).toBe(513)
  })
})
