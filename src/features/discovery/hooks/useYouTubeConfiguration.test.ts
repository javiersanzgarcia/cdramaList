import { resolveYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'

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
})
