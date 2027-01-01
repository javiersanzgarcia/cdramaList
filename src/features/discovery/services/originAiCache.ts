import { normalizeOriginCountry } from '@/features/series/services/origin'

import type { SeriesOriginCountry } from '@/features/series/types'

const CACHE_PREFIX = 'cdramalist:ai-origin:v1:'

function cacheKey(text: string): string {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return `${CACHE_PREFIX}${(hash >>> 0).toString(36)}`
}

export function readCachedAiOrigin(text: string): SeriesOriginCountry | undefined {
  try {
    const raw = localStorage.getItem(cacheKey(text))
    return raw ? normalizeOriginCountry(JSON.parse(raw)) : undefined
  } catch (error) {
    console.warn('[cdramalist]', error)
    return undefined
  }
}

export function writeCachedAiOrigin(text: string, originCountry: SeriesOriginCountry): void {
  try {
    localStorage.setItem(cacheKey(text), JSON.stringify(originCountry))
  } catch (error) {
    console.warn('[cdramalist]', error)
  }
}
