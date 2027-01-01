import {
  YOUTUBE_IFRAME_API_SRC,
  YOUTUBE_PLAYER_TIMEOUT_MS
} from '@/features/playback/services/constants'
import { t } from '@/i18n'

import type { YTNamespace } from '@/features/playback/types'

export type { PlaybackHandle, YTNamespace, YTPlayer } from '@/features/playback/types'

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YTNamespace> | null = null

export function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise

  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      reject(new Error(t('playback.youtube_api.timeout_error')))
    }, YOUTUBE_PLAYER_TIMEOUT_MS)

    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      window.clearTimeout(timeout)
      if (window.YT?.Player) resolve(window.YT)
      else reject(new Error(t('playback.youtube_api.unavailable_error')))
    }

    if (!document.querySelector('script[data-youtube-iframe-api]')) {
      const script = document.createElement('script')
      script.src = YOUTUBE_IFRAME_API_SRC
      script.async = true
      script.dataset.youtubeIframeApi = 'true'
      script.addEventListener('error', () => {
        window.clearTimeout(timeout)
        reject(new Error(t('playback.youtube_api.load_error')))
      })
      document.head.appendChild(script)
    }
  }).catch((error: unknown) => {
    apiPromise = null
    throw error
  })

  return apiPromise
}
