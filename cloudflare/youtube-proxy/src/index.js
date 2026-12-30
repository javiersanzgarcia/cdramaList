const ALLOWED_ORIGINS =
  'https://javiersanzgarcia.github.io,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173'
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

const ALLOWED_ENDPOINTS = new Set([
  'videos',
  'search',
  'playlists',
  'playlistItems',
  'channels',
  'channelSections',
  'commentThreads'
])

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3'
const SEARCH_LANGUAGE = 'es'
const MAX_PARAMS = 30
const MAX_PARAM_LENGTH = 500
const RATE_WINDOW_MS = 60_000
const MAX_REQUESTS_PER_WINDOW = 600
const requestWindows = new Map()

function allowedOrigins(env) {
  const configured = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  return configured.length > 0 ? configured : ALLOWED_ORIGINS
}

function originAllowed(request, env) {
  const origin = request.headers.get('Origin')
  if (!origin) return false
  return allowedOrigins(env).includes(origin)
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  }
}

function jsonResponse(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(origin)
    }
  })
}

function isRateLimited(ip) {
  const now = Date.now()
  const entry = requestWindows.get(ip)
  if (!entry || now - entry.start >= RATE_WINDOW_MS) {
    requestWindows.set(ip, { start: now, count: 1 })
    return false
  }
  entry.count += 1
  return entry.count > MAX_REQUESTS_PER_WINDOW
}

function safeParams(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const entries = Object.entries(value)
  if (entries.length > MAX_PARAMS) return null

  const params = new URLSearchParams()
  for (const [key, item] of entries) {
    if (typeof item !== 'string' || item.length > MAX_PARAM_LENGTH) return null
    if (!/^[a-zA-Z]+$/.test(key)) return null
    params.set(key, item)
  }
  if (!params.has('hl')) params.set('hl', SEARCH_LANGUAGE)
  return params
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? ''
    if (!originAllowed(request, env)) {
      return jsonResponse({ error: 'Origen no permitido.' }, 403, null)
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) })
    }
    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Método no permitido.' }, 405, origin)
    }

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    if (isRateLimited(ip)) {
      const limited = jsonResponse(
        { error: 'Demasiadas peticiones. Inténtalo de nuevo en un minuto.' },
        429,
        origin
      )
      limited.headers.set('Retry-After', '60')
      return limited
    }

    const apiKey = (env.YOUTUBE_API_KEY ?? '').trim()
    if (!apiKey) {
      return jsonResponse({ error: 'La clave de YouTube no está configurada.' }, 503, origin)
    }

    let payload
    try {
      payload = await request.json()
    } catch {
      return jsonResponse({ error: 'El cuerpo debe ser JSON válido.' }, 400, origin)
    }

    const endpoint = payload?.endpoint
    const params = safeParams(payload?.params)
    if (typeof endpoint !== 'string' || !ALLOWED_ENDPOINTS.has(endpoint) || !params) {
      return jsonResponse({ error: 'Petición no válida.' }, 400, origin)
    }

    params.set('key', apiKey)
    const url = `${YOUTUBE_API_BASE}/${endpoint}?${params.toString()}`

    let response
    try {
      response = await fetch(url, {
        headers: { Accept: 'application/json' },
        cf: { cacheTtl: 0 }
      })
    } catch {
      return jsonResponse({ error: 'No se pudo conectar con YouTube.' }, 502, origin)
    }

    const body = await response.text()
    return new Response(body, {
      status: response.status,
      headers: {
        'Content-Type':
          response.headers.get('Content-Type') ?? 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...corsHeaders(origin)
      }
    })
  }
}
