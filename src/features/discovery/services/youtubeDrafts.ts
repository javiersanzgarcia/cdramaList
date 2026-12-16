import type { ChapterCandidate, PlaylistData } from '@/features/discovery/types'
import type { Part, Series, SeriesDraft } from '@/features/series/types'
import { detectPartFromTitles, stripPartMarkers } from '@/features/series/services/parts'
import { discoverSeriesUpdates } from '@/features/discovery/services/seriesUpdates'
import {
  fetchChannelUploads,
  fetchPlaylist
} from '@/features/discovery/services/youtubePlaylists'
import { MAX_PLAYLIST_ITEMS } from '@/features/discovery/services/constants'
import {
  channelUrlFor,
  fetchVideoMeta,
  fetchVideoMetaWithoutKey,
  resolveChannel,
  youtubeThumbnail
} from '@/features/discovery/services/youtubeApi'
import type { VideoMeta } from '@/features/discovery/services/youtubeApi'
import { toPart } from '@/features/discovery/services/seriesCandidateRanking'

export function candidateToPart(
  candidate: ChapterCandidate,
  options: { partNumber?: number; isFinal?: boolean } = {}
): Part {
  return {
    videoId: candidate.videoId,
    title: candidate.title,
    description: candidate.description,
    partNumber: options.partNumber,
    totalParts: candidate.totalParts,
    isFinal: options.isFinal ?? candidate.isFinal,
    durationSeconds: candidate.durationSeconds,
    publishedAt: candidate.publishedAt,
    thumbnail: candidate.thumbnail ?? youtubeThumbnail(candidate.videoId),
    channelId: candidate.channelId,
    channelTitle: candidate.channelTitle,
    channelUrl: candidate.channelUrl,
    addedAt: Date.now()
  }
}

export function buildManualDraft(video: VideoMeta): SeriesDraft {
  const part = toPart(video, detectPartFromTitles(video.originalTitle, video.title))

  return {
    title: stripPartMarkers(video.title),
    channelId: video.channelId,
    channelTitle: video.channelTitle,
    channelUrl: video.channelUrl,
    thumbnail: video.thumbnail ?? part.thumbnail,
    parts: [part],
    source: 'manual',
    warnings: [
      'Se ha añadido solo este vídeo. Puedes añadir más partes desde la serie o configurar la clave de YouTube para buscarlas automáticamente.'
    ],
    selectedIds: [video.videoId]
  }
}

export function buildPlaylistDraft(playlist: PlaylistData): SeriesDraft {
  const warnings: string[] = []

  if (playlist.truncated) {
    warnings.push(
      `La lista es muy larga. Se han importado las primeras ${MAX_PLAYLIST_ITEMS} partes.`
    )
  }

  if (playlist.parts.length === 0) {
    warnings.push('La lista no contiene vídeos disponibles.')
  } else if (playlist.parts.length > 1) {
    warnings.push('Revisa que todas las partes pertenezcan a la misma historia.')
  }

  return {
    title: playlist.title,
    channelId: playlist.channelId,
    channelTitle: playlist.channelTitle,
    channelUrl: channelUrlFor(playlist.channelId),
    thumbnail: playlist.thumbnail,
    parts: playlist.parts,
    source: 'playlist',
    warnings,
    selectedIds: playlist.parts.map((part) => part.videoId)
  }
}

export async function discoverVideoSeries(
  videoId: string,
  apiKey: string
): Promise<SeriesDraft> {
  const original = await fetchVideoMeta(videoId, apiKey)
  const title = stripPartMarkers(original.title)

  const seed: Series = {
    id: 'draft',
    title,
    aliases: [],
    channelId: original.channelId,
    channelTitle: original.channelTitle,
    channelUrl: original.channelUrl,
    thumbnail: original.thumbnail,
    parts: [toPart(original, detectPartFromTitles(original.originalTitle, original.title))],
    watched: [],
    favorite: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  const update = await discoverSeriesUpdates(seed, apiKey)
  const warnings = [...update.warnings]

  if (update.parts.length === 1 && update.candidates.length === 0) {
    warnings.push(
      'No se han encontrado más capítulos en el canal ni en todo YouTube. Puedes añadirlos manualmente desde la serie.'
    )
  } else if (update.candidates.length > 0) {
    warnings.push(
      'Revisa los posibles capítulos: solo se guardarán los que añadas manualmente.'
    )
  }

  return {
    title,
    channelId: update.channelId ?? original.channelId,
    channelTitle: update.channelTitle || original.channelTitle,
    channelUrl: update.channelUrl ?? original.channelUrl,
    thumbnail: original.thumbnail ?? update.parts[0]?.thumbnail,
    parts: update.parts,
    candidates: update.candidates,
    source: 'search',
    warnings,
    selectedIds: update.parts.map((part) => part.videoId)
  }
}

export async function discoverPlaylist(
  playlistId: string,
  apiKey: string
): Promise<SeriesDraft> {
  return buildPlaylistDraft(await fetchPlaylist(playlistId, apiKey))
}

export function buildChannelDraft(
  channel: { channelId: string; title: string; thumbnail?: string; channelUrl: string },
  videos: VideoMeta[]
): SeriesDraft {
  const ordered = [...videos].sort((a, b) =>
    (a.publishedAt ?? '').localeCompare(b.publishedAt ?? '')
  )
  const parts = ordered.map((video, index) => {
    const info = detectPartFromTitles(video.originalTitle, video.title)
    const part: Part = {
      videoId: video.videoId,
      title: video.title,
      description: video.description,
      partNumber: info.partNumber ?? index + 1,
      totalParts: info.totalParts ?? ordered.length,
      isFinal: info.isFinal,
      durationSeconds: video.durationSeconds,
      publishedAt: video.publishedAt,
      thumbnail: video.thumbnail ?? youtubeThumbnail(video.videoId),
      channelId: video.channelId ?? channel.channelId,
      channelTitle: video.channelTitle || channel.title,
      channelUrl: video.channelUrl ?? channel.channelUrl,
      addedAt: Date.now()
    }
    return part
  })

  const warnings: string[] = []
  if (parts.length === 0) {
    warnings.push('El canal no tiene vídeos públicos disponibles.')
  } else {
    warnings.push('Revisa que los vídeos pertenezcan a la misma historia antes de guardarlos.')
  }
  if (videos.length >= MAX_PLAYLIST_ITEMS) {
    warnings.push(`Se han importado los ${MAX_PLAYLIST_ITEMS} vídeos más recientes del canal.`)
  }

  return {
    title: channel.title,
    channelId: channel.channelId,
    channelTitle: channel.title,
    channelUrl: channel.channelUrl,
    thumbnail: channel.thumbnail ?? parts[0]?.thumbnail,
    parts,
    source: 'playlist',
    warnings,
    selectedIds: parts.map((part) => part.videoId)
  }
}

export async function discoverChannel(
  ref: { channelId?: string; channelHandle?: string; channelUser?: string },
  apiKey: string
): Promise<SeriesDraft> {
  const channel = await resolveChannel(ref, apiKey)
  const videos = await fetchChannelUploads(channel.channelId, apiKey)
  return buildChannelDraft(channel, videos)
}

export async function fetchManualVideo(
  videoId: string,
  apiKey?: string
): Promise<SeriesDraft> {
  const video = apiKey
    ? await fetchVideoMeta(videoId, apiKey)
    : await fetchVideoMetaWithoutKey(videoId)

  return buildManualDraft(video)
}
