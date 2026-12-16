import { APP_NAME } from '@/utils/constants'

interface YouTubeUsage {
  day: string
  count: number
  lastRequestAt?: number
}

const USAGE_KEY = `${APP_NAME}:youtube-usage`

function localDay(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function emptyUsage(day = localDay()): YouTubeUsage {
  return { day, count: 0 }
}

export function getYouTubeUsage(): YouTubeUsage {
  try {
    const raw = localStorage.getItem(USAGE_KEY)
    if (!raw) return emptyUsage()
    const value = JSON.parse(raw) as Partial<YouTubeUsage>
    const day = localDay()
    if (
      value.day !== day ||
      typeof value.count !== 'number' ||
      !Number.isFinite(value.count)
    ) {
      return emptyUsage(day)
    }
    return {
      day,
      count: Math.max(0, Math.floor(value.count)),
      lastRequestAt:
        typeof value.lastRequestAt === 'number' && Number.isFinite(value.lastRequestAt)
          ? value.lastRequestAt
          : undefined
    }
  } catch (cause) {
    console.warn('[cdramalist]', cause)
    return emptyUsage()
  }
}

export function recordYouTubeRequest(): YouTubeUsage {
  const current = getYouTubeUsage()
  const next: YouTubeUsage = {
    day: current.day,
    count: current.count + 1,
    lastRequestAt: Date.now()
  }
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify(next))
  } catch (cause) {
    console.warn('[cdramalist]', cause)
  }
  return next
}
