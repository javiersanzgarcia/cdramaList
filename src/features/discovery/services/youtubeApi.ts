import { parseIsoDuration } from '@/utils/format'
import {
  YOUTUBE_API_BASE,
  YOUTUBE_CACHE_TTL_COMMENTS_MS,
  YOUTUBE_CACHE_TTL_CHANNELS_MS,
  YOUTUBE_CACHE_TTL_CHANNEL_SECTIONS_MS,
  YOUTUBE_CACHE_TTL_PLAYLIST_ITEMS_MS,
  YOUTUBE_CACHE_TTL_PLAYLISTS_MS,
  YOUTUBE_CACHE_TTL_VIDEOS_MS,
  YOUTUBE_CHANNEL_BASE,
  YOUTUBE_CHANNEL_FALLBACK,
  YOUTUBE_HOSTS,
  YOUTUBE_MAX_VIDEOS_PER_REQUEST,
  YOUTUBE_OEMBED_URL,
  YOUTUBE_PROXIES,
  YOUTUBE_PROXY_TIMEOUT_MS,
  getYouTubeProxyUrl,
  YOUTUBE_REQUEST_TIMEOUT_MS,
  YOUTUBE_SEARCH_LANGUAGE,
  YOUTUBE_SEARCH_MAX_RESULTS,
  YOUTUBE_THUMBNAIL_BASE,
  YOUTUBE_VIDEO_FALLBACK_TITLE,
  YOUTUBE_WATCH_URL
} from '@/features/discovery/services/constants'
import {
  readYouTubeCache,
  writeYouTubeCache
} from '@/features/discovery/services/youtubeCache'
import { recordYouTubeRequest } from '@/features/discovery/services/youtubeUsage'
import type {
  ParsedYouTubeUrl,
  Thumbnails,
  VideoAvailability,
  VideoMeta
} from '@/features/discovery/types'
import { recordDiagnostic } from '@/features/diagnostics/services/diagnostics'
import { t } from '@/i18n'

export type { ParsedYouTubeUrl, Thumbnails, VideoMeta } from '@/features/discovery/types'

interface VideoSnippet {
  title: string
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

interface VideoAvailabilityItem {
  id: string
  status?: {
    embeddable?: boolean
    privacyStatus?: string
    uploadStatus?: string
  }
}

interface SearchItem {
  id: { videoId?: string; playlistId?: string }
  snippet: VideoSnippet
}

interface CommentThreadsResponse {
  items?: {
    snippet?: {
      topLevelComment?: {
        snippet?: { textOriginal?: string; textDisplay?: string }
      }
    }
  }[]
}

export class YouTubeError extends Error {
  reason?: string
  httpStatus?: number

  constructor(message: string, reason?: string, httpStatus?: number) {
    super(message)
    this.name = 'YouTubeError'
    this.reason = reason
    this.httpStatus = httpStatus
  }
}

const VIDEO_ID = /^[\w-]{11}$/
const PLAYLIST_ID = /^[\w-]{10,}$/

const CACHE_TTL_BY_ENDPOINT: Record<string, number> = {
  commentThreads: YOUTUBE_CACHE_TTL_COMMENTS_MS,
  videos: YOUTUBE_CACHE_TTL_VIDEOS_MS,
  channels: YOUTUBE_CACHE_TTL_CHANNELS_MS,
  channelSections: YOUTUBE_CACHE_TTL_CHANNEL_SECTIONS_MS,
  playlists: YOUTUBE_CACHE_TTL_PLAYLISTS_MS,
  playlistItems: YOUTUBE_CACHE_TTL_PLAYLIST_ITEMS_MS
}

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

function rejectedRequestMessage(
  reason: string | undefined,
  detail: string,
  useProxy: boolean
): string {
  const normalizedReason = reason?.toLowerCase() ?? ''

  if (normalizedReason === 'accessnotconfigured') {
    return t(
      useProxy
        ? 'discovery.youtube.api_not_enabled_worker'
        : 'discovery.youtube.api_not_enabled_local'
    )
  }
  if (normalizedReason === 'keyinvalid' || normalizedReason === 'invalidkey') {
    return t(
      useProxy ? 'discovery.youtube.key_invalid_worker' : 'discovery.youtube.key_invalid_local'
    )
  }
  if (normalizedReason === 'iprefererblocked') {
    return t(
      useProxy ? 'discovery.youtube.ip_blocked_worker' : 'discovery.youtube.ip_blocked_local'
    )
  }
  if (normalizedReason === 'forbidden' || /permission denied/i.test(detail)) {
    return t(
      useProxy
        ? 'discovery.youtube.permission_denied_worker'
        : 'discovery.youtube.permission_denied_local'
    )
  }
  return t('discovery.youtube.request_rejected', { detail })
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function parseErrorBody(body: unknown): { reason?: string; detail?: string } {
  if (!body || typeof body !== 'object') return {}
  const record = body as Record<string, unknown>
  const error = record.error
  if (typeof error === 'string') return { detail: error }
  if (!error || typeof error !== 'object') return {}
  const google = error as {
    message?: unknown
    errors?: Array<{ reason?: unknown }>
  }
  return {
    reason: typeof google.errors?.[0]?.reason === 'string' ? google.errors[0].reason : undefined,
    detail: typeof google.message === 'string' ? google.message : undefined
  }
}

function isTransientRateLimit(status: number, reason: string | undefined, detail: string): boolean {
  if (status !== 429 && status !== 503) return false
  const normalizedReason = (reason ?? '').toLowerCase()
  if (normalizedReason === 'quotaexceeded') return false
  if (normalizedReason === 'ratelimitexceeded' && /per day|daily/i.test(detail)) return false
  return true
}

export async function fetchJson<T>(
  endpoint: string,
  params: Record<string, string>,
  apiKey: string
): Promise<T> {
  const ttlMs = CACHE_TTL_BY_ENDPOINT[endpoint]
  let cacheKey: string | undefined
  if (ttlMs) {
    const cacheParams = { ...params, hl: params.hl ?? YOUTUBE_SEARCH_LANGUAGE }
    cacheKey = `${endpoint}:${JSON.stringify(
      Object.fromEntries(Object.entries(cacheParams).sort(([a], [b]) => a.localeCompare(b)))
    )}`
    const cached = readYouTubeCache<T>(cacheKey, ttlMs)
    if (cached !== undefined) return cached
  }

  const url = new URL(`${YOUTUBE_API_BASE}/${endpoint}`)

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }
  if (!url.searchParams.has('hl')) url.searchParams.set('hl', YOUTUBE_SEARCH_LANGUAGE)

  const proxyUrl = getYouTubeProxyUrl()
  const useProxy = proxyUrl.length > 0
  const target = useProxy ? new URL(proxyUrl) : url
  if (!useProxy) url.searchParams.set('key', apiKey)

  for (let attempt = 0; attempt < 3; attempt += 1) {
    let response: Response
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), YOUTUBE_REQUEST_TIMEOUT_MS)
    try {
      recordYouTubeRequest()
      response = await fetch(target.toString(), {
        method: useProxy ? 'POST' : 'GET',
        headers: useProxy ? { 'Content-Type': 'application/json' } : undefined,
        body: useProxy
          ? JSON.stringify({ endpoint, params: Object.fromEntries(url.searchParams) })
          : undefined,
        signal: controller.signal
      })
    } catch (error) {
      console.warn('[cdramalist]', error)
      recordDiagnostic({
        source: 'youtube',
        message: controller.signal.aborted
          ? t('discovery.youtube.timeout_diagnostic')
          : t('discovery.youtube.network_diagnostic'),
        code: controller.signal.aborted ? 'timeout' : 'network'
      })
      throw new YouTubeError(
        controller.signal.aborted
          ? t('discovery.youtube.timeout_error')
          : t('discovery.youtube.network_error')
      )
    } finally {
      clearTimeout(timeout)
    }

    if (!response.ok) {
      let body: unknown
      try {
        body = await response.json()
      } catch (error) {
        console.warn('[cdramalist]', error)
        body = undefined
      }

      const { reason, detail: parsedDetail } = parseErrorBody(body)
      const detail =
        parsedDetail ?? `YouTube respondió con el código ${response.status}.`

      const dailyQuotaExceeded =
        reason === 'quotaExceeded' ||
        (reason === 'rateLimitExceeded' && /per day|daily/i.test(detail))
      if (dailyQuotaExceeded) {
        recordDiagnostic({
          source: 'youtube',
          message: t('discovery.youtube.quota_diagnostic'),
          code: 'quotaExceeded',
          httpStatus: response.status
        })
        throw new YouTubeError(
          t('discovery.youtube.quota_exceeded'),
          'quotaExceeded',
          response.status
        )
      }

      if (isTransientRateLimit(response.status, reason, detail) && attempt < 2) {
        const retryAfterHeader = response.headers.get('Retry-After')
        const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : NaN
        const delayMs = Number.isFinite(retryAfterSeconds)
          ? Math.max(1_000, retryAfterSeconds * 1_000)
          : 2_000 * (attempt + 1)
        recordDiagnostic({
          source: 'youtube',
          message: t('discovery.youtube.rate_limited_diagnostic'),
          code: 'rate_limited',
          httpStatus: response.status
        })
        await wait(delayMs)
        continue
      }

      if (response.status === 400 || response.status === 403) {
        console.warn('[cdramalist]', detail)
        recordDiagnostic({
          source: 'youtube',
          message: t('discovery.youtube.rejected_diagnostic', {
            reason: reason ?? 'http_error',
            detail
          }),
          code: reason ?? 'http_error',
          httpStatus: response.status
        })
        throw new YouTubeError(
          rejectedRequestMessage(reason, detail, useProxy),
          reason,
          response.status
        )
      }

      if (response.status === 404) {
        recordDiagnostic({
          source: 'youtube',
          message: t('discovery.youtube.not_found_diagnostic'),
          code: reason ?? 'not_found',
          httpStatus: response.status
        })
        throw new YouTubeError(
          t('discovery.youtube.not_found_diagnostic'),
          reason,
          response.status
        )
      }

      recordDiagnostic({
        source: 'youtube',
        message: t('discovery.youtube.generic_error_diagnostic'),
        code: reason ?? 'http_error',
        httpStatus: response.status
      })
      throw new YouTubeError(detail, reason, response.status)
    }

    const data = (await response.json()) as T
    if (cacheKey) writeYouTubeCache(cacheKey, data)
    return data
  }

  throw new YouTubeError(t('discovery.youtube.generic_error_diagnostic'))
}

export function parseYouTubeUrl(input: string): ParsedYouTubeUrl | null {
  const value = input.trim()
  if (!value) return null

  if (VIDEO_ID.test(value)) return { videoId: value }
  if (!value.startsWith('http') && PLAYLIST_ID.test(value)) return { playlistId: value }

  let url: URL
  try {
    url = new URL(value.startsWith('http') ? value : `https://${value}`)
  } catch (error) {
    console.warn('[cdramalist]', error)
    return null
  }

  const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '')
  if (!YOUTUBE_HOSTS.includes(host as (typeof YOUTUBE_HOSTS)[number])) {
    return null
  }

  let videoId = url.searchParams.get('v') ?? undefined
  const playlistId = url.searchParams.get('list') ?? undefined
  let channelId: string | undefined
  let channelHandle: string | undefined
  let channelUser: string | undefined

  const segments = url.pathname.split('/').filter(Boolean)
  if (host === 'youtu.be') {
    videoId = segments[0]
  } else {
    if (!videoId && ['shorts', 'embed', 'live', 'v'].includes(segments[0] ?? '')) {
      videoId = segments[1]
    }
    if (segments[0] === 'channel' && segments[1]) {
      channelId = segments[1]
    } else if (segments[0]?.startsWith('@')) {
      channelHandle = segments[0].slice(1)
    } else if (segments[0] === 'user' && segments[1]) {
      channelUser = segments[1]
    } else if (segments[0] === 'c' && segments[1]) {
      channelHandle = segments[1]
    }
  }

  if (videoId && !VIDEO_ID.test(videoId)) videoId = undefined
  if (playlistId && !PLAYLIST_ID.test(playlistId)) return null
  if (channelId && !/^UC[\w-]{22}$/.test(channelId)) channelId = undefined
  channelHandle = channelHandle?.trim() || undefined
  channelUser = channelUser?.trim() || undefined

  if (!videoId && !playlistId && !channelId && !channelHandle && !channelUser) return null

  return { videoId, playlistId, channelId, channelHandle, channelUser }
}

export async function fetchVideoMeta(videoId: string, apiKey: string): Promise<VideoMeta> {
  const data = await fetchJson<{ items?: VideoItem[] }>(
    'videos',
    { part: 'snippet,contentDetails', id: videoId },
    apiKey
  )
  const item = data.items?.[0]

  if (!item) {
    throw new YouTubeError(t('discovery.youtube.video_not_found'))
  }

  return toVideoMeta(item)
}

interface ChannelMetaResource {
  id: string
  snippet?: {
    title?: string
    thumbnails?: Thumbnails
  }
}

export interface ChannelMeta {
  channelId: string
  title: string
  thumbnail?: string
  channelUrl: string
}

export async function resolveChannel(
  ref: { channelId?: string; channelHandle?: string; channelUser?: string },
  apiKey: string
): Promise<ChannelMeta> {
  const params: Record<string, string> = { part: 'snippet', maxResults: '1' }
  if (ref.channelId) {
    params.id = ref.channelId
  } else if (ref.channelHandle) {
    const handle = ref.channelHandle.startsWith('@')
      ? ref.channelHandle
      : `@${ref.channelHandle}`
    params.forHandle = handle
  } else if (ref.channelUser) {
    params.forUsername = ref.channelUser
  } else {
    throw new YouTubeError(t('discovery.youtube.channel_unrecognized'))
  }

  let data = await fetchJson<{ items?: ChannelMetaResource[] }>('channels', params, apiKey)
  let item = data.items?.[0]

  if (!item && ref.channelHandle) {
    const handle = ref.channelHandle.replace(/^@/, '')
    data = await fetchJson<{ items?: ChannelMetaResource[] }>(
      'channels',
      { part: 'snippet', maxResults: '1', forHandle: `@${handle}` },
      apiKey
    )
    item = data.items?.[0]
  }

  if (!item) {
    throw new YouTubeError(t('discovery.youtube.channel_not_found'))
  }

  const channelId = item.id
  return {
    channelId,
    title: item.snippet?.title?.trim() || t('discovery.youtube.channel_title_fallback'),
    thumbnail: pickThumbnail(item.snippet?.thumbnails),
    channelUrl: channelUrlFor(channelId)
  }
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

async function checkVideoAvailability(videoId: string): Promise<VideoAvailability> {
  const endpoint = `${YOUTUBE_OEMBED_URL}?url=${encodeURIComponent(`${YOUTUBE_WATCH_URL}${videoId}`)}&format=json`
  const url = `https://noembed.com/embed?url=${encodeURIComponent(`${YOUTUBE_WATCH_URL}${videoId}`)}`

  for (const candidate of [url, endpoint]) {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), YOUTUBE_PROXY_TIMEOUT_MS)

    try {
      const response = await fetch(candidate, { signal: controller.signal })
      if (response.status === 404) return 'unavailable'
      if (response.status === 401 || response.status === 403) continue
      if (!response.ok) continue

      const data = (await response.json()) as { error?: string; title?: string }
      if (typeof data.title === 'string' && data.title.trim()) return 'available'
      if (typeof data.error === 'string' && data.error.trim()) {
        return 'unavailable'
      }
    } catch (error) {
      console.warn('[cdramalist]', error)
    } finally {
      window.clearTimeout(timeout)
    }
  }

  return 'unknown'
}

async function checkVideoAvailabilityFromApi(
  ids: string[],
  apiKey: string
): Promise<Map<string, VideoAvailability>> {
  const data = await fetchJson<{ items?: VideoAvailabilityItem[] }>(
    'videos',
    {
      part: 'status',
      id: ids.join(','),
      maxResults: String(ids.length)
    },
    apiKey
  )
  const byId = new Map((data.items ?? []).map((item) => [item.id, item]))

  return new Map(
    ids.map((id) => {
      const item = byId.get(id)
      const unavailable =
        !item ||
        item.status?.embeddable === false ||
        item.status?.privacyStatus === 'private' ||
        item.status?.uploadStatus === 'deleted'
      return [id, unavailable ? 'unavailable' : 'available']
    })
  )
}

export async function getVideoAvailability(
  ids: string[],
  apiKey: string
): Promise<Map<string, VideoAvailability>> {
  const unique = [...new Set(ids.filter((id) => VIDEO_ID.test(id)))]
  const result = new Map<string, VideoAvailability>()

  for (let index = 0; index < unique.length; index += YOUTUBE_MAX_VIDEOS_PER_REQUEST) {
    const chunk = unique.slice(index, index + YOUTUBE_MAX_VIDEOS_PER_REQUEST)
    try {
      const availability = await checkVideoAvailabilityFromApi(chunk, apiKey)
      for (const [id, status] of availability) result.set(id, status)
    } catch (error) {
      console.warn('[cdramalist]', error)
      const entries = await Promise.all(
        chunk.map(async (id) => [id, await checkVideoAvailability(id)] as const)
      )
      for (const [id, status] of entries) result.set(id, status)
    }
  }

  return result
}

export interface SearchYouTubeVideosOptions {
  maxResults?: number
  channelId?: string
  publishedAfter?: string
  order?: 'date' | 'rating' | 'relevance' | 'title' | 'videoCount' | 'viewCount'
}

/** Cada consulta cuesta 100 unidades de cuota. */
export async function searchYouTubeVideos(
  query: string,
  apiKey: string,
  maxResultsOrOptions: number | SearchYouTubeVideosOptions = YOUTUBE_SEARCH_MAX_RESULTS
): Promise<VideoMeta[]> {
  const term = query.trim()
  if (!term) return []
  const options =
    typeof maxResultsOrOptions === 'number'
      ? { maxResults: maxResultsOrOptions }
      : maxResultsOrOptions
  const maxResults = options.maxResults ?? YOUTUBE_SEARCH_MAX_RESULTS

  const params: Record<string, string> = {
    part: 'snippet',
    q: term,
    type: 'video',
    maxResults: String(Math.min(Math.max(maxResults, 1), YOUTUBE_MAX_VIDEOS_PER_REQUEST)),
    order: options.order ?? 'relevance',
    relevanceLanguage: YOUTUBE_SEARCH_LANGUAGE
  }
  if (options.channelId) params.channelId = options.channelId
  if (options.publishedAfter) params.publishedAfter = options.publishedAfter

  const data = await fetchJson<{ items?: SearchItem[] }>('search', params, apiKey)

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

  const details = await fetchVideosByIds(
    videos.map((video) => video.videoId),
    apiKey
  ).catch((cause) => {
    console.warn('[cdramalist]', cause)
    return new Map<string, VideoMeta>()
  })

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

export async function fetchTopComment(
  videoId: string,
  apiKey: string
): Promise<string | undefined> {
  const data = await fetchJson<CommentThreadsResponse>(
    'commentThreads',
    { part: 'snippet', videoId, maxResults: '1', order: 'relevance' },
    apiKey
  )
  const comment = data.items?.[0]?.snippet?.topLevelComment?.snippet
  return typeof comment?.textOriginal === 'string' ? comment.textOriginal : undefined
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
    } catch (error) {
      console.warn('[cdramalist]', error)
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
