import { APP_NAME } from '@/utils/constants'

import type { YouTubeUsage } from '@/features/discovery/types'

const USAGE_KEY = `${APP_NAME}:youtube-usage`

const listeners = new Set<() => void>()

export function subscribeYouTubeUsage(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function notifyYouTubeUsage(): void {
  for (const listener of listeners) listener()
}

export function localDay(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function emptyUsage(day = localDay()): YouTubeUsage {
  return { day, count: 0 }
}

export function normalizeYouTubeUsage(value: unknown): YouTubeUsage | undefined {
  if (!value || typeof value !== 'object') return undefined
  const record = value as Partial<YouTubeUsage>
  const day = typeof record.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.day)
    ? record.day
    : undefined
  if (!day || typeof record.count !== 'number' || !Number.isFinite(record.count)) {
    return undefined
  }
  return {
    day,
    count: Math.max(0, Math.floor(record.count)),
    lastRequestAt:
      typeof record.lastRequestAt === 'number' && Number.isFinite(record.lastRequestAt)
        ? record.lastRequestAt
        : undefined
  }
}

export function mergeYouTubeUsage(
  local: YouTubeUsage,
  remote?: YouTubeUsage
): YouTubeUsage {
  if (!remote) return local
  if (local.day !== remote.day) {
    return local.day > remote.day ? local : remote
  }
  return {
    day: local.day,
    count: Math.max(local.count, remote.count),
    lastRequestAt: Math.max(local.lastRequestAt ?? 0, remote.lastRequestAt ?? 0) || undefined
  }
}

export function getYouTubeUsage(): YouTubeUsage {
  try {
    const raw = localStorage.getItem(USAGE_KEY)
    if (!raw) return emptyUsage()
    const value = normalizeYouTubeUsage(JSON.parse(raw))
    if (!value || value.day !== localDay()) return emptyUsage()
    return value
  } catch (cause) {
    console.warn('[cdramalist]', cause)
    return emptyUsage()
  }
}

export function setYouTubeUsage(usage: YouTubeUsage): YouTubeUsage {
  const normalized = normalizeYouTubeUsage(usage) ?? emptyUsage()
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify(normalized))
  } catch (cause) {
    console.warn('[cdramalist]', cause)
  }
  notifyYouTubeUsage()
  return normalized
}

export function recordYouTubeRequest(): YouTubeUsage {
  const current = getYouTubeUsage()
  return setYouTubeUsage({
    day: current.day,
    count: current.count + 1,
    lastRequestAt: Date.now()
  })
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === USAGE_KEY) notifyYouTubeUsage()
  })
}
