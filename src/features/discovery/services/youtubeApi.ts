import { parseIsoDuration } from '@/utils/format'
import type { ParsedYouTubeUrl, Thumbnails, VideoMeta } from '@/features/discovery/types'
import {
  YOUTUBE_API_BASE,
  YOUTUBE_CHANNEL_BASE,
  YOUTUBE_CHANNEL_FALLBACK,
  YOUTUBE_HOSTS,
  YOUTUBE_MAX_VIDEOS_PER_REQUEST,
  YOUTUBE_OEMBED_URL,
  YOUTUBE_PROXIES,
  YOUTUBE_PROXY_TIMEOUT_MS,
  YOUTUBE_REQUEST_TIMEOUT_MS,
  YOUTUBE_SEARCH_LANGUAGE,
  YOUTUBE_SEARCH_MAX_RESULTS,
  YOUTUBE_THUMBNAIL_BASE,
  YOUTUBE_VIDEO_FALLBACK_TITLE,
  YOUTUBE_WATCH_URL
} from '@/features/discovery/services/constants'

export type { ParsedYouTubeUrl, Thumbnails, VideoMeta } from '@/features/discovery/types'

interface VideoSnippet {
  title: string
  /** YouTube pone aquí el título traducido al idioma pedido con `hl`. */
  localized?: { title?: string; description?: string }
  channelId: string
  channelTitle: string
  publishedAt: string
  description?: string
  tags?: string[]
  defaultLanguage?: string
  thumbnails?: Thumbnails
}

interface VideoItem {
  id: string
  snippet: VideoSnippet
  contentDetails?: { duration?: string }
}

interface SearchItem {
  id: { videoId?: string; playlistId?: string }
  snippet: VideoSnippet
}

interface GoogleErrorBody {
  error?: {
    message?: string
    errors?: { reason?: string; message?: string }[]
  }
}

export class YouTubeError extends Error {
  reason?: string

  constructor(message: string, reason?: string) {
    super(message)
    this.name = 'YouTubeError'
    this.reason = reason
  }
}

const VIDEO_ID = /^[\w-]{11}$/
const PLAYLIST_ID = /^[\w-]{10,}$/

export function youtubeThumbnail(videoId: string): string {
  return `${YOUTUBE_THUMBNAIL_BASE}/${videoId}/hqdefault.jpg`
}

export function channelUrlFor(channelId: string): string {
  return `${YOUTUBE_CHANNEL_BASE}/${channelId}`
}

export function pickThumbnail(thumbnails?: Thumbnails): string | undefined {
  return (
    thumbnails?.maxres?.url ??
    thumbnails?.standard?.url ??
    thumbnails?.high?.url ??
    thumbnails?.medium?.url ??
    thumbnails?.default?.url
  )
}

/**
 * `snippet.title` suele ser el título original (coreano, chino…), aunque se
 * pida `hl=es`. La traducción está en `snippet.localized.title`. Si no hay
 * localización, se conserva el original para no perder el título.
 */
export function pickLocalizedTitle(snippet: {
  title: string
  localized?: { title?: string }
}): string {
  return snippet.localized?.title?.trim() || snippet.title
}

function toVideoMeta(item: VideoItem): VideoMeta {
  const title = pickLocalizedTitle(item.snippet)
  return {
    videoId: item.id,
    title,
    originalTitle: title !== item.snippet.title ? item.snippet.title : undefined,
    channelId: item.snippet.channelId,
    channelTitle: item.snippet.channelTitle,
    channelUrl: item.snippet.channelId ? channelUrlFor(item.snippet.channelId) : undefined,
    publishedAt: item.snippet.publishedAt,
    description: item.snippet.description,
    tags: item.snippet.tags,
    defaultLanguage: item.snippet.defaultLanguage,
    thumbnail: pickThumbnail(item.snippet.thumbnails) ?? youtubeThumbnail(item.id),
    durationSeconds: parseIsoDuration(item.contentDetails?.duration)
  }
}

export async function fetchJson<T>(
  endpoint: string,
  params: Record<string, string>,
  apiKey: string
): Promise<T> {
  const url = new URL(`${YOUTUBE_API_BASE}/${endpoint}`)

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }
  // Sin `hl`, `videos.list` devuelve el título original aunque la UI sea
  // española. Con `hl=es`, la traducción aparece en `snippet.localized`.
  if (!url.searchParams.has('hl')) url.searchParams.set('hl', YOUTUBE_SEARCH_LANGUAGE)
  url.searchParams.set('key', apiKey)

  let response: Response
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), YOUTUBE_REQUEST_TIMEOUT_MS)
  try {
    response = await fetch(url.toString(), { signal: controller.signal })
  } catch {
    throw new YouTubeError(
      controller.signal.aborted
        ? 'YouTube tardó demasiado en responder. Inténtalo de nuevo.'
        : 'No se pudo conectar con YouTube. Revisa tu conexión.'
    )
  } finally {
    clearTimeout(timeout)
  }

  if (!response.ok) {
    let body: GoogleErrorBody | undefined
    try {
      body = (await response.json()) as GoogleErrorBody
    } catch {
      body = undefined
    }

    const reason = body?.error?.errors?.[0]?.reason
    const detail =
      body?.error?.message ?? `YouTube respondió con el código ${response.status}.`

    // YouTube devuelve `quotaExceeded` en algunos endpoints y
    // `rateLimitExceeded` (con «per day» en el detalle) en `search.list`.
    const dailyQuotaExceeded =
      reason === 'quotaExceeded' ||
      (reason === 'rateLimitExceeded' && /per day|daily/i.test(detail))
    if (dailyQuotaExceeded) {
      throw new YouTubeError(
        'Se ha agotado la cuota diaria de búsquedas de YouTube. Se reinicia a medianoche (hora del Pacífico).',
        'quotaExceeded'
      )
    }

    if (response.status === 400 || response.status === 403) {
      throw new YouTubeError(
        'La clave de API no es válida o no tiene permiso para YouTube Data API v3. Revísala en Ajustes.',
        reason
      )
    }

    if (response.status === 404) {
      throw new YouTubeError('No se encontró el vídeo o la lista de reproducción.', reason)
    }

    throw new YouTubeError(detail, reason)
  }

  return (await response.json()) as T
}

export function parseYouTubeUrl(input: string): ParsedYouTubeUrl | null {
  const value = input.trim()
  if (!value) return null

  if (VIDEO_ID.test(value)) return { videoId: value }
  if (!value.startsWith('http') && PLAYLIST_ID.test(value)) return { playlistId: value }

  let url: URL
  try {
    url = new URL(value.startsWith('http') ? value : `https://${value}`)
  } catch {
    return null
  }

  const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '')
  if (!YOUTUBE_HOSTS.includes(host as (typeof YOUTUBE_HOSTS)[number])) {
    return null
  }

  let videoId = url.searchParams.get('v') ?? undefined
  const playlistId = url.searchParams.get('list') ?? undefined

  if (host === 'youtu.be') {
    videoId = url.pathname.split('/').filter(Boolean)[0]
  } else {
    const segments = url.pathname.split('/').filter(Boolean)
    if (!videoId && ['shorts', 'embed', 'live', 'v'].includes(segments[0] ?? '')) {
      videoId = segments[1]
    }
  }

  if (videoId && !VIDEO_ID.test(videoId)) videoId = undefined
  if (playlistId && !PLAYLIST_ID.test(playlistId)) return null
  if (!videoId && !playlistId) return null

  return { videoId, playlistId }
}

export async function fetchVideoMeta(videoId: string, apiKey: string): Promise<VideoMeta> {
  const data = await fetchJson<{ items?: VideoItem[] }>(
    'videos',
    { part: 'snippet,contentDetails', id: videoId },
    apiKey
  )
  const item = data.items?.[0]

  if (!item) {
    throw new YouTubeError(
      'No se encontró el vídeo. Puede ser privado o haber sido eliminado.'
    )
  }

  return toVideoMeta(item)
}

export async function fetchVideosByIds(
  ids: string[],
  apiKey: string
): Promise<Map<string, VideoMeta>> {
  const unique = [...new Set(ids.filter((id) => VIDEO_ID.test(id)))]
  const result = new Map<string, VideoMeta>()
  if (unique.length === 0) return result

  const chunks: string[][] = []
  for (let index = 0; index < unique.length; index += YOUTUBE_MAX_VIDEOS_PER_REQUEST) {
    chunks.push(unique.slice(index, index + YOUTUBE_MAX_VIDEOS_PER_REQUEST))
  }

  const pages = await Promise.all(
    chunks.map((chunk) =>
      fetchJson<{ items?: VideoItem[] }>(
        'videos',
        {
          part: 'snippet,contentDetails',
          id: chunk.join(','),
          maxResults: String(YOUTUBE_MAX_VIDEOS_PER_REQUEST)
        },
        apiKey
      )
    )
  )

  for (const page of pages) {
    for (const item of page.items ?? []) {
      result.set(item.id, toVideoMeta(item))
    }
  }

  return result
}

/**
 * Comprueba por oEmbed (sin clave ni cuota) si un vídeo sigue disponible.
 * Solo devuelve `true` cuando el proveedor confirma que no existe/no está
 * disponible; ante errores de red o respuestas ambiguas devuelve `false`.
 */
async function isVideoUnavailable(videoId: string): Promise<boolean> {
  const endpoint = `${YOUTUBE_OEMBED_URL}?url=${encodeURIComponent(`${YOUTUBE_WATCH_URL}${videoId}`)}&format=json`
  const url = `https://noembed.com/embed?url=${encodeURIComponent(`${YOUTUBE_WATCH_URL}${videoId}`)}`

  for (const candidate of [url, endpoint]) {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), YOUTUBE_PROXY_TIMEOUT_MS)

    try {
      const response = await fetch(candidate, { signal: controller.signal })
      if (response.status === 404 || response.status === 401 || response.status === 403) {
        return true
      }
      if (!response.ok) continue

      const data = (await response.json()) as { error?: string; title?: string }
      if (typeof data.error === 'string' && /not found|404|unauthorized/i.test(data.error)) {
        return true
      }
      if (typeof data.title === 'string' && data.title.trim()) return false
    } catch {
      // Red/timeout: no se puede confirmar, se prueba siguiente o se ignora.
    } finally {
      window.clearTimeout(timeout)
    }
  }

  return false
}

/**
 * Devuelve los IDs confirmados como no disponibles en YouTube.
 * No usa cuota de API; comprueba por oEmbed y solo marca cuando hay señal
 * explícita de indisponibilidad.
 */
export async function findUnavailableVideoIds(ids: string[]): Promise<Set<string>> {
  const unique = [...new Set(ids.filter((id) => VIDEO_ID.test(id)))]
  if (unique.length === 0) return new Set()

  const checks = await Promise.all(
    unique.map(async (id) => [id, await isVideoUnavailable(id)] as const)
  )
  return new Set(checks.filter(([, unavailable]) => unavailable).map(([id]) => id))
}

/**
 * Busca vídeos en todo YouTube, no solo en un canal. Cada consulta cuesta 100
 * unidades de cuota; la actualización de una serie hace varias consultas
 * independientes (título, alias, descripción y partes) con un límite.
 */
export async function searchYouTubeVideos(
  query: string,
  apiKey: string,
  maxResults = YOUTUBE_SEARCH_MAX_RESULTS
): Promise<VideoMeta[]> {
  const term = query.trim()
  if (!term) return []

  const data = await fetchJson<{ items?: SearchItem[] }>(
    'search',
    {
      part: 'snippet',
      q: term,
      type: 'video',
      maxResults: String(Math.min(Math.max(maxResults, 1), YOUTUBE_MAX_VIDEOS_PER_REQUEST)),
      order: 'relevance',
      relevanceLanguage: YOUTUBE_SEARCH_LANGUAGE
    },
    apiKey
  )

  const videos = (data.items ?? [])
    .filter((item) => item.id.videoId)
    .map((item) => {
      const title = pickLocalizedTitle(item.snippet)
      return {
        videoId: item.id.videoId as string,
        title,
        originalTitle: title !== item.snippet.title ? item.snippet.title : undefined,
        channelId: item.snippet.channelId,
        channelTitle: item.snippet.channelTitle,
        channelUrl: channelUrlFor(item.snippet.channelId),
        publishedAt: item.snippet.publishedAt,
        description: item.snippet.description,
        tags: item.snippet.tags,
        defaultLanguage: item.snippet.defaultLanguage,
        thumbnail:
          pickThumbnail(item.snippet.thumbnails) ?? youtubeThumbnail(item.id.videoId as string)
      }
    })

  // `search.list` no trae duración ni título localizado: `videos.list` da ambos
  // en la misma llamada, así que se aprovecha para corregir el título original
  // que YouTube devuelve en la búsqueda (por ejemplo, en coreano).
  const details = await fetchVideosByIds(
    videos.map((video) => video.videoId),
    apiKey
  ).catch(() => new Map<string, VideoMeta>())

  return videos.map((video) => {
    const detail = details.get(video.videoId)
    return {
      ...video,
      title: detail?.title ?? video.title,
      originalTitle: detail?.originalTitle ?? video.originalTitle,
      description: detail?.description ?? video.description,
      durationSeconds: detail?.durationSeconds
    }
  })
}

export async function fetchVideoMetaWithoutKey(videoId: string): Promise<VideoMeta> {
  const endpoint = `${YOUTUBE_OEMBED_URL}?url=${encodeURIComponent(`${YOUTUBE_WATCH_URL}${videoId}`)}&format=json`

  const proxies = YOUTUBE_PROXIES.map((proxy) => `${proxy}${encodeURIComponent(endpoint)}`)

  for (const proxy of proxies) {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), YOUTUBE_PROXY_TIMEOUT_MS)

    try {
      const response = await fetch(proxy, { signal: controller.signal })
      if (!response.ok) continue

      const data = (await response.json()) as {
        title?: string
        author_name?: string
        author_url?: string
        thumbnail_url?: string
      }

      return {
        videoId,
        title: data.title || YOUTUBE_VIDEO_FALLBACK_TITLE,
        channelTitle: data.author_name || YOUTUBE_CHANNEL_FALLBACK,
        channelUrl: data.author_url,
        thumbnail: data.thumbnail_url || youtubeThumbnail(videoId)
      }
    } catch {
      // Probamos el siguiente proxy.
    } finally {
      window.clearTimeout(timeout)
    }
  }

  return {
    videoId,
    title: YOUTUBE_VIDEO_FALLBACK_TITLE,
    channelTitle: YOUTUBE_CHANNEL_FALLBACK,
    thumbnail: youtubeThumbnail(videoId)
  }
}
