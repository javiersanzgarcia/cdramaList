import { APP_NAME } from '@/utils/constants'

const CACHE_PREFIX = `${APP_NAME}:youtube-cache:v1:`

interface CacheEntry<T> {
  at: number
  value: T
}

function storageKey(key: string): string {
  return `${CACHE_PREFIX}${key}`
}

export function readYouTubeCache<T>(key: string, ttlMs: number): T | undefined {
  const keyName = storageKey(key)
  try {
    const raw = window.sessionStorage.getItem(keyName)
    if (!raw) return undefined
    const entry = JSON.parse(raw) as CacheEntry<T>
    if (!Number.isFinite(entry.at) || Date.now() - entry.at > ttlMs) {
      window.sessionStorage.removeItem(keyName)
      return undefined
    }
    return entry.value
  } catch (error) {
    console.warn('[cdramalist]', error)
    return undefined
  }
}

export function writeYouTubeCache<T>(key: string, value: T): void {
  const entry: CacheEntry<T> = { at: Date.now(), value }
  try {
    window.sessionStorage.setItem(storageKey(key), JSON.stringify(entry))
  } catch (error) {
    console.warn('[cdramalist]', error)
  }
}

export function clearYouTubeCache(): void {
  try {
    const keys: string[] = []
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const name = window.sessionStorage.key(index)
      if (name?.startsWith(CACHE_PREFIX)) keys.push(name)
    }
    for (const name of keys) window.sessionStorage.removeItem(name)
  } catch (error) {
    console.warn('[cdramalist]', error)
  }
}
