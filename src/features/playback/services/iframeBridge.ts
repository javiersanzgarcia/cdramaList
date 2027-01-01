import {
  YOUTUBE_IFRAME_HANDSHAKE_ATTEMPTS,
  YOUTUBE_IFRAME_HANDSHAKE_MS,
  YOUTUBE_MESSAGE_ORIGINS
} from '@/features/playback/services/constants'

import type { IframeBridge } from '@/features/playback/types'

export type { IframeBridge } from '@/features/playback/types'

interface InfoDelivery {
  event?: string
  info?: {
    currentTime?: number
    playerState?: number
  }
}

export function createIframeBridge(
  iframe: HTMLIFrameElement,
  onStateChange: (state: number) => void
): IframeBridge {
  let seconds = 0
  let state = -1
  let answered = false
  let attempts = 0

  function send(message: Record<string, unknown>) {
    try {
      iframe.contentWindow?.postMessage(JSON.stringify(message), '*')
    } catch (error) {
      console.warn('[cdramalist]', error)
    }
  }

  function listen() {
    send({ event: 'listening', id: 1, channel: 'widget' })
  }

  listen()
  const handshake = window.setInterval(() => {
    listen()
    attempts += 1
    if (answered || attempts >= YOUTUBE_IFRAME_HANDSHAKE_ATTEMPTS) {
      window.clearInterval(handshake)
    }
  }, YOUTUBE_IFRAME_HANDSHAKE_MS)

  function handleMessage(event: MessageEvent) {
    if (event.source !== iframe.contentWindow) return
    if (!YOUTUBE_MESSAGE_ORIGINS.includes(event.origin)) return
    if (typeof event.data !== 'string') return

    let data: InfoDelivery
    try {
      data = JSON.parse(event.data) as InfoDelivery
    } catch (error) {
      console.warn('[cdramalist]', error)
      return
    }
    if (data.event !== 'infoDelivery' && data.event !== 'initialDelivery') return
    if (!data.info) return

    answered = true
    if (typeof data.info.currentTime === 'number' && Number.isFinite(data.info.currentTime)) {
      seconds = data.info.currentTime
    }
    if (typeof data.info.playerState === 'number' && data.info.playerState !== state) {
      state = data.info.playerState
      onStateChange(state)
    }
  }

  window.addEventListener('message', handleMessage)

  return {
    getCurrentTime: () => seconds,
    getPlayerState: () => state,
    destroy: () => {
      window.clearInterval(handshake)
      window.removeEventListener('message', handleMessage)
    }
  }
}
