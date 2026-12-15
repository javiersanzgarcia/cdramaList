import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from './index.js'

const ORIGIN = 'https://javiersanzgarcia.github.io'
const ENV = {
  ALLOWED_ORIGINS: ORIGIN,
  YOUTUBE_API_KEY: 'secreto-del-worker'
}

function makeRequest(body, origin = ORIGIN) {
  return new Request('https://worker.test/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body)
  })
}

describe('Proxy de YouTube', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('inyecta la clave del Worker y mantiene hl=es', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const response = await worker.fetch(
      makeRequest({ endpoint: 'search', params: { part: 'snippet', q: 'drama' } }),
      ENV
    )

    expect(response.status).toBe(200)
    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.pathname).toBe('/youtube/v3/search')
    expect(url.searchParams.get('key')).toBe('secreto-del-worker')
    expect(url.searchParams.get('hl')).toBe('es')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
  })

  it('rechaza orígenes no permitidos', async () => {
    const response = await worker.fetch(
      makeRequest({ endpoint: 'videos', params: {} }, 'https://otro.test'),
      ENV
    )
    expect(response.status).toBe(403)
  })

  it('rechaza endpoints que no son de YouTube Data API', async () => {
    const response = await worker.fetch(
      makeRequest({ endpoint: 'channels/delete', params: {} }),
      ENV
    )
    expect(response.status).toBe(400)
  })

  it('conserva el error de cuota de YouTube', async () => {
    const body = JSON.stringify({
      error: { errors: [{ reason: 'quotaExceeded' }], message: 'Cuota agotada' }
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status: 403 })))

    const response = await worker.fetch(
      makeRequest({ endpoint: 'search', params: { q: 'drama' } }),
      ENV
    )

    expect(response.status).toBe(403)
    expect((await response.json()).error.errors[0].reason).toBe('quotaExceeded')
  })
})
