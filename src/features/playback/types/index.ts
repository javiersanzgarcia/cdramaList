export interface YTPlayer {
  cueVideoById: (options: { videoId: string; startSeconds?: number }) => void
  getCurrentTime: () => number
  getPlayerState: () => number
  playVideo: () => void
  pauseVideo: () => void
  destroy: () => void
}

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

export interface IframeBridge {
  getCurrentTime: () => number
  getPlayerState: () => number
  destroy: () => void
}
