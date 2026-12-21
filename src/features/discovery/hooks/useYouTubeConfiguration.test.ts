import { resolveYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import {
  ENV_YOUTUBE_PROXY_URL,
  getYouTubeProxyUrl
} from '@/features/discovery/services/constants'

describe('resolveYouTubeConfiguration', () => {
  it('considera configurado el proxy aunque no haya clave en el navegador', () => {
    expect(resolveYouTubeConfiguration('', '', 'https://example.workers.dev')).toEqual({
      apiKey: '',
      youtubeConfigured: true,
      apiKeyLocked: true
    })
  })

  it('no considera configurado el servicio sin clave ni proxy', () => {
    expect(resolveYouTubeConfiguration('', '', '')).toEqual({
      apiKey: '',
      youtubeConfigured: false,
      apiKeyLocked: false
    })
  })

  it('toma el proxy por defecto de la configuración compartida', () => {
    expect(resolveYouTubeConfiguration('', '')).toEqual(
      resolveYouTubeConfiguration('', '', ENV_YOUTUBE_PROXY_URL)
    )
    expect(getYouTubeProxyUrl()).toBe(ENV_YOUTUBE_PROXY_URL)
  })
})
