import { APP_NAME } from '@/utils/constants'

import type { Series } from '@/features/series/types'

interface ShareableSeriesPart {
  videoId: string
  title: string
  partNumber?: number
  totalParts?: number
  durationSeconds?: number
  publishedAt?: string
}

interface ShareableSeries {
  app: string
  title: string
  channelTitle: string
  channelUrl?: string
  parts: ShareableSeriesPart[]
}

export function buildShareableSeries(series: Series): ShareableSeries {
  return {
    app: APP_NAME,
    title: series.title,
    channelTitle: series.channelTitle,
    channelUrl: series.channelUrl,
    parts: series.parts.map((part) => ({
      videoId: part.videoId,
      title: part.title,
      partNumber: part.partNumber,
      totalParts: part.totalParts,
      durationSeconds: part.durationSeconds,
      publishedAt: part.publishedAt
    }))
  }
}

function downloadShareFile(series: Series, text: string): void {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${APP_NAME}-${series.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export async function shareSeries(series: Series): Promise<void> {
  const text = JSON.stringify(buildShareableSeries(series), null, 2)
  const file = new File([text], `${APP_NAME}-serie.json`, { type: 'application/json' })

  if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
    await navigator.share({
      title: series.title,
      text: `Serie compartida desde ${APP_NAME}`,
      files: [file]
    })
    return
  }

  downloadShareFile(series, text)
}
