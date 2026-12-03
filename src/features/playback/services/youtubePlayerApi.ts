import {
  YOUTUBE_IFRAME_API_SRC,
  YOUTUBE_PLAYER_TIMEOUT_MS
} from '@/features/playback/services/constants'

export interface YTPlayer {
  cueVideoById: (options: { videoId: string; startSeconds?: number }) => void
  getCurrentTime: () => number
  getPlayerState: () => number
  playVideo: () => void
  pauseVideo: () => void
  destroy: () => void
}

/** Lo que la API oficial y el puente del iframe saben hacer por igual. */
export interface PlaybackHandle {
  getCurrentTime: () => number
  getPlayerState: () => number
  cueVideoById?: (options: { videoId: string; startSeconds?: number }) => void
}

export interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: () => void
        onStateChange?: (event: { data: number }) => void
        onError?: () => void
      }
    }
  ) => YTPlayer
}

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
      reject(new Error('YouTube no ha respondido a tiempo.'))
    }, YOUTUBE_PLAYER_TIMEOUT_MS)

    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      window.clearTimeout(timeout)
      if (window.YT?.Player) resolve(window.YT)
      else reject(new Error('La API de YouTube no está disponible.'))
    }

    if (!document.querySelector('script[data-youtube-iframe-api]')) {
      const script = document.createElement('script')
      script.src = YOUTUBE_IFRAME_API_SRC
      script.async = true
      script.dataset.youtubeIframeApi = 'true'
      script.addEventListener('error', () => {
        window.clearTimeout(timeout)
        reject(new Error('No se pudo cargar el reproductor de YouTube.'))
      })
      document.head.appendChild(script)
    }
  }).catch((error: unknown) => {
    apiPromise = null
    throw error
  })

  return apiPromise
}
