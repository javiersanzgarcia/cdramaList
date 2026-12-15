import { useAppStore } from '@/context/appStore'

const ENV_YOUTUBE_API_KEY = import.meta.env.DEV
  ? (import.meta.env.VITE_YOUTUBE_API_KEY ?? '').trim()
  : ''
const ENV_YOUTUBE_PROXY_URL = (import.meta.env.VITE_YOUTUBE_PROXY_URL ?? '').trim()

export function resolveYouTubeConfiguration(
  apiKeyOverride: string,
  envApiKey = ENV_YOUTUBE_API_KEY,
  proxyUrl = ENV_YOUTUBE_PROXY_URL
) {
  const apiKey = envApiKey || apiKeyOverride

  return {
    apiKey,
    youtubeConfigured: apiKey.length > 0 || proxyUrl.length > 0,
    apiKeyLocked: envApiKey.length > 0 || proxyUrl.length > 0
  }
}

export function useYouTubeConfiguration() {
  const apiKeyOverride = useAppStore((state) => state.apiKeyOverride)
  return resolveYouTubeConfiguration(apiKeyOverride)
}
