import type { Part } from '@/features/series/types'
import type { PlaylistData } from '@/features/discovery/types'
import { detectPartFromTitles } from '@/features/series/model/parts'
import {
  YouTubeError,
  channelUrlFor,
  fetchJson,
  fetchVideosByIds,
  pickLocalizedTitle,
  pickThumbnail,
  youtubeThumbnail
} from '@/features/discovery/model/youtubeApi'
import type { Thumbnails, VideoMeta } from '@/features/discovery/model/youtubeApi'
import {
  MAX_PLAYLIST_ITEMS,
  YOUTUBE_DELETED_VIDEO_TITLE,
  YOUTUBE_PLAYLIST_PAGE_SIZE,
  YOUTUBE_PRIVATE_VIDEO_TITLE
} from '@/features/discovery/model/constants'

interface PlaylistItem {
  id: string
  snippet: {
    title: string
    channelId?: string
    channelTitle?: string
    videoOwnerChannelId?: string
    videoOwnerChannelTitle?: string
    publishedAt?: string
    description?: string
    thumbnails?: Thumbnails
    resourceId?: { videoId?: string }
  }
  contentDetails?: { videoId?: string }
}

interface PlaylistResource {
  id: string
  snippet: {
    title: string
    localized?: { title?: string }
    channelId: string
    channelTitle: string
    publishedAt?: string
    description?: string
    thumbnails?: Thumbnails
  }
  contentDetails?: { itemCount?: number }
}

interface ChannelResource {
  contentDetails?: {
    relatedPlaylists?: { uploads?: string }
  }
}

export async function fetchPlaylist(
  playlistId: string,
  apiKey: string
): Promise<PlaylistData> {
  const meta = await fetchJson<{ items?: PlaylistResource[] }>(
    'playlists',
    { part: 'snippet,contentDetails', id: playlistId },
    apiKey
  )
  const playlist = meta.items?.[0]

  if (!playlist) {
    throw new YouTubeError(
      'No se encontró la lista de reproducción. Puede ser privada o haber sido eliminada.'
    )
  }

  const items: PlaylistItem[] = []
  const seenTokens = new Set<string>()
  let pageToken: string | undefined

  do {
    const params: Record<string, string> = {
      part: 'snippet,contentDetails',
      playlistId,
      maxResults: String(YOUTUBE_PLAYLIST_PAGE_SIZE)
    }
    if (pageToken) params.pageToken = pageToken

    const page = await fetchJson<{
      items?: PlaylistItem[]
      nextPageToken?: string
    }>('playlistItems', params, apiKey)

    for (const item of page.items ?? []) {
      if (items.length >= MAX_PLAYLIST_ITEMS) break
      items.push(item)
    }

    pageToken = page.nextPageToken
    if (pageToken && seenTokens.has(pageToken)) pageToken = undefined
    if (pageToken) seenTokens.add(pageToken)
  } while (pageToken && items.length < MAX_PLAYLIST_ITEMS)

  const videoIds = items
    .map((item) => item.contentDetails?.videoId ?? item.snippet.resourceId?.videoId)
    .filter((id): id is string => Boolean(id))
  const durations = await fetchVideosByIds(videoIds, apiKey).catch(
    () => new Map<string, VideoMeta>()
  )
  const parts: Part[] = []

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index]
    const videoId = item.contentDetails?.videoId ?? item.snippet.resourceId?.videoId
    // `playlistItems` no trae títulos localizados: se aprovecha la consulta a
    // `videos.list` que ya se hace para las duraciones.
    const meta = videoId ? durations.get(videoId) : undefined
    const title = meta?.title ?? item.snippet.title
    const originalTitle = meta?.originalTitle

    if (
      !videoId ||
      title === YOUTUBE_DELETED_VIDEO_TITLE ||
      title === YOUTUBE_PRIVATE_VIDEO_TITLE
    )
      continue

    // El título localizado puede haber perdido el número de capítulo: se mira
    // primero el original y se conserva el título traducido para la interfaz.
    const info = detectPartFromTitles(originalTitle, title)
    // Una lista puede mezclar vídeos de varios canales: se guarda el de cada
    // parte para poder abrirlos desde la ficha de la serie.
    const channelId =
      meta?.channelId ?? item.snippet.videoOwnerChannelId ?? item.snippet.channelId
    const channelTitle =
      meta?.channelTitle ||
      item.snippet.videoOwnerChannelTitle ||
      item.snippet.channelTitle
    const channelUrl =
      meta?.channelUrl ?? (channelId ? channelUrlFor(channelId) : undefined)
    parts.push({
      videoId,
      title,
      partNumber: info.partNumber ?? index + 1,
      totalParts: info.totalParts ?? items.length,
      isFinal: info.isFinal,
      durationSeconds: meta?.durationSeconds,
      publishedAt: item.snippet.publishedAt,
      thumbnail: pickThumbnail(item.snippet.thumbnails) ?? youtubeThumbnail(videoId),
      channelId,
      channelTitle,
      channelUrl,
      addedAt: Date.now()
    })
  }

  return {
    playlistId,
    title: pickLocalizedTitle(playlist.snippet),
    channelId: playlist.snippet.channelId,
    channelTitle: playlist.snippet.channelTitle,
    thumbnail: pickThumbnail(playlist.snippet.thumbnails) ?? parts[0]?.thumbnail,
    parts,
    truncated: items.length >= MAX_PLAYLIST_ITEMS
  }
}

export async function fetchChannelUploads(
  channelId: string,
  apiKey: string,
  limit = MAX_PLAYLIST_ITEMS
): Promise<VideoMeta[]> {
  const channelData = await fetchJson<{ items?: ChannelResource[] }>(
    'channels',
    { part: 'contentDetails', id: channelId },
    apiKey
  )
  const uploads = channelData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads
  if (!uploads) return []

  const items: PlaylistItem[] = []
  const seenTokens = new Set<string>()
  let pageToken: string | undefined

  do {
    const params: Record<string, string> = {
      part: 'snippet,contentDetails',
      playlistId: uploads,
      maxResults: String(YOUTUBE_PLAYLIST_PAGE_SIZE)
    }
    if (pageToken) params.pageToken = pageToken

    const page = await fetchJson<{
      items?: PlaylistItem[]
      nextPageToken?: string
    }>('playlistItems', params, apiKey)

    for (const item of page.items ?? []) {
      if (items.length >= limit) break
      items.push(item)
    }

    pageToken = page.nextPageToken
    if (pageToken && seenTokens.has(pageToken)) pageToken = undefined
    if (pageToken) seenTokens.add(pageToken)
  } while (pageToken && items.length < limit)

  const videoIds = items
    .map((item) => item.contentDetails?.videoId ?? item.snippet.resourceId?.videoId)
    .filter((id): id is string => Boolean(id))
  const durations = await fetchVideosByIds(videoIds, apiKey).catch(
    () => new Map<string, VideoMeta>()
  )
  const videos: VideoMeta[] = []

  for (const item of items) {
    const videoId = item.contentDetails?.videoId ?? item.snippet.resourceId?.videoId
    const meta = videoId ? durations.get(videoId) : undefined
    const title = meta?.title ?? item.snippet.title
    const originalTitle = meta?.originalTitle

    if (
      !videoId ||
      title === YOUTUBE_DELETED_VIDEO_TITLE ||
      title === YOUTUBE_PRIVATE_VIDEO_TITLE
    )
      continue

    const ownerId = item.snippet.videoOwnerChannelId ?? item.snippet.channelId ?? channelId
    videos.push({
      videoId,
      title,
      originalTitle,
      channelId: ownerId,
      channelTitle: item.snippet.videoOwnerChannelTitle ?? item.snippet.channelTitle ?? '',
      channelUrl: ownerId ? channelUrlFor(ownerId) : undefined,
      publishedAt: item.snippet.publishedAt,
      description: durations.get(videoId)?.description ?? item.snippet.description,
      thumbnail: pickThumbnail(item.snippet.thumbnails) ?? youtubeThumbnail(videoId),
      durationSeconds: durations.get(videoId)?.durationSeconds
    })
  }

  return videos
}
