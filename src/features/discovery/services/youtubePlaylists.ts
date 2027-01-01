import { detectPartFromTitles } from '@/features/series/services/parts'
import {
  YouTubeError,
  channelUrlFor,
  fetchJson,
  fetchVideosByIds,
  pickLocalizedTitle,
  pickThumbnail,
  youtubeThumbnail
} from '@/features/discovery/services/youtubeApi'
import {
  MAX_PLAYLIST_ITEMS,
  YOUTUBE_DELETED_VIDEO_TITLE,
  YOUTUBE_PLAYLIST_PAGE_SIZE,
  YOUTUBE_PRIVATE_VIDEO_TITLE
} from '@/features/discovery/services/constants'
import { t } from '@/i18n'

import type { Part } from '@/features/series/types'
import type { PlaylistData } from '@/features/discovery/types'
import type { Thumbnails, VideoMeta } from '@/features/discovery/services/youtubeApi'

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

async function loadPlaylistItems(
  playlistId: string,
  apiKey: string,
  limit: number
): Promise<PlaylistItem[]> {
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
      if (items.length >= limit) break
      items.push(item)
    }

    pageToken = page.nextPageToken
    if (pageToken && seenTokens.has(pageToken)) pageToken = undefined
    if (pageToken) seenTokens.add(pageToken)
  } while (pageToken && items.length < limit)

  return items
}

async function fetchPlaylistVideoDetails(
  items: PlaylistItem[],
  apiKey: string
): Promise<Map<string, VideoMeta>> {
  const videoIds = items
    .map((item) => item.contentDetails?.videoId ?? item.snippet.resourceId?.videoId)
    .filter((id): id is string => Boolean(id))
  return fetchVideosByIds(videoIds, apiKey).catch((cause) => {
    console.warn('[cdramalist]', cause)
    return new Map<string, VideoMeta>()
  })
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
    throw new YouTubeError(t('discovery.youtube_playlists.playlist_not_found'))
  }

  const items = await loadPlaylistItems(playlistId, apiKey, MAX_PLAYLIST_ITEMS)
  const durations = await fetchPlaylistVideoDetails(items, apiKey)
  const parts: Part[] = []

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index]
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

    const info = detectPartFromTitles(originalTitle, title)
    const channelId =
      meta?.channelId ?? item.snippet.videoOwnerChannelId ?? item.snippet.channelId
    const channelTitle =
      meta?.channelTitle || item.snippet.videoOwnerChannelTitle || item.snippet.channelTitle
    const channelUrl = meta?.channelUrl ?? (channelId ? channelUrlFor(channelId) : undefined)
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

interface ChannelSectionResource {
  contentDetails?: { playlists?: string[] }
}

export async function fetchChannelPlaylists(
  channelId: string,
  apiKey: string
): Promise<Array<{ playlistId: string; title: string }>> {
  const sections = await fetchJson<{ items?: ChannelSectionResource[] }>(
    'channelSections',
    { part: 'contentDetails', channelId, maxResults: '50' },
    apiKey
  )
  const ids = [
    ...new Set(
      (sections.items ?? [])
        .flatMap((item) => item.contentDetails?.playlists ?? [])
        .filter((id): id is string => typeof id === 'string' && id.length >= 10)
    )
  ].slice(0, 50)
  if (ids.length === 0) return []

  const details = await fetchJson<{ items?: PlaylistResource[] }>(
    'playlists',
    { part: 'snippet', id: ids.join(',') },
    apiKey
  )
  return (details.items ?? []).map((item) => ({
    playlistId: item.id,
    title: pickLocalizedTitle(item.snippet)
  }))
}

export async function fetchPlaylistVideos(
  playlistId: string,
  apiKey: string,
  limit = MAX_PLAYLIST_ITEMS
): Promise<VideoMeta[]> {
  const items = await loadPlaylistItems(playlistId, apiKey, limit)
  const details = await fetchPlaylistVideoDetails(items, apiKey)
  const videos: VideoMeta[] = []

  for (const item of items) {
    const videoId = item.contentDetails?.videoId ?? item.snippet.resourceId?.videoId
    if (!videoId) continue
    const detail = details.get(videoId)
    const title = detail?.title ?? item.snippet.title
    if (
      title === YOUTUBE_DELETED_VIDEO_TITLE ||
      title === YOUTUBE_PRIVATE_VIDEO_TITLE
    )
      continue
    const channelId =
      detail?.channelId ?? item.snippet.videoOwnerChannelId ?? item.snippet.channelId
    videos.push({
      videoId,
      title,
      originalTitle: detail?.originalTitle,
      channelId,
      channelTitle:
        detail?.channelTitle ||
        item.snippet.videoOwnerChannelTitle ||
        item.snippet.channelTitle ||
        '',
      channelUrl: detail?.channelUrl ?? (channelId ? channelUrlFor(channelId) : undefined),
      publishedAt: item.snippet.publishedAt,
      description: detail?.description ?? item.snippet.description,
      tags: detail?.tags,
      defaultLanguage: detail?.defaultLanguage,
      thumbnail:
        detail?.thumbnail ?? pickThumbnail(item.snippet.thumbnails) ?? youtubeThumbnail(videoId),
      durationSeconds: detail?.durationSeconds
    })
  }

  return videos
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

  const items = await loadPlaylistItems(uploads, apiKey, limit)
  const durations = await fetchPlaylistVideoDetails(items, apiKey)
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
