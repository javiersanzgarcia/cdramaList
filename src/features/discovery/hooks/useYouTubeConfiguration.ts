import { useAppStore } from '@/store/appStore'
import { ENV_YOUTUBE_PROXY_URL } from '@/features/discovery/services/constants'

const ENV_YOUTUBE_API_KEY = import.meta.env.DEV
  ? (import.meta.env.VITE_YOUTUBE_API_KEY ?? '').trim()
  : ''

interface YouTubeConfiguration {
  apiKey: string
  youtubeConfigured: boolean
  apiKeyLocked: boolean
}

export function resolveYouTubeConfiguration(
  apiKeyOverride: string,
  envApiKey = ENV_YOUTUBE_API_KEY,
  proxyUrl = ENV_YOUTUBE_PROXY_URL
): YouTubeConfiguration {
  const apiKey = envApiKey || apiKeyOverride

  return {
    apiKey,
    youtubeConfigured: apiKey.length > 0 || proxyUrl.length > 0,
    apiKeyLocked: envApiKey.length > 0 || proxyUrl.length > 0
  }
}

export function useYouTubeConfiguration(): YouTubeConfiguration {
  const apiKeyOverride = useAppStore((state) => state.apiKeyOverride)
  return resolveYouTubeConfiguration(apiKeyOverride)
}
