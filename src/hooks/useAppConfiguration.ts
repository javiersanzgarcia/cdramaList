const ENV_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()
const ENV_SEMANTIC_API_URL = (import.meta.env.VITE_SEMANTIC_API_URL ?? '').trim()

export function useAppConfiguration() {
  return {
    clientId: ENV_CLIENT_ID,
    semanticEndpoint: ENV_SEMANTIC_API_URL,
    semanticConfigured: ENV_SEMANTIC_API_URL.length > 0
  }
}
