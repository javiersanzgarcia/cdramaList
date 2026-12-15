const semanticEndpoint = (import.meta.env.VITE_SEMANTIC_API_URL ?? '').trim()

export const APP_CONFIGURATION = {
  googleClientId: (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim(),
  semanticEndpoint,
  semanticConfigured: semanticEndpoint.length > 0
}
