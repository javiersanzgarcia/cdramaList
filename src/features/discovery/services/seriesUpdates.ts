import type { RankedCandidate, SeriesUpdate, VideoMeta } from '@/features/discovery/types'
import type { Part, Series } from '@/features/series/types'
import {
  detectPartFromTitles,
  extractDescriptionTitle,
  sortParts
} from '@/features/series/services/parts'
import { detectOriginCountryFromMetadata } from '@/features/series/services/origin'
import {
  keywordConfidenceBonus,
  normalizedBaseTitle,
  sharedTokenCount,
  titleJaccard,
  titleSimilarity,
  tokenCount
} from '@/features/series/services/titleMatching'
import {
  buildSynonymAliases,
  fetchSynonyms,
  pickSynonymWordsFromTexts
} from '@/features/discovery/services/synonyms'
import {
  YouTubeError,
  fetchTopComment,
  fetchVideoMeta,
  fetchVideosByIds,
  searchYouTubeVideos
} from '@/features/discovery/services/youtubeApi'
import {
  extractEmojiSignature,
  extractVideoIdsFromText,
  hasSeasonMarker,
  hasSharedEmoji
} from '@/features/discovery/services/seriesSignature'
import type { SearchYouTubeVideosOptions } from '@/features/discovery/services/youtubeApi'
import {
  fetchChannelPlaylists,
  fetchChannelUploads,
  fetchPlaylistVideos
} from '@/features/discovery/services/youtubePlaylists'
import {
  candidateScore,
  pickDescriptionReference,
  toCandidate,
  toPart,
  uniqueTitles
} from '@/features/discovery/services/seriesCandidateRanking'
import { buildSeriesUpdateQueries } from '@/features/discovery/services/seriesUpdateQueries'
import { analyzeSeriesUpdateSemantic } from '@/features/discovery/services/seriesUpdateSemantic'

export {
  buildSeriesUpdateQueries,
  pickSearchQueries
} from '@/features/discovery/services/seriesUpdateQueries'
import { t } from '@/i18n'
import {
  CANDIDATE_SCORE_PLAYLIST_BONUS,
  DEEP_CHANNEL_UPLOAD_LIMIT,
  DEEP_MAX_GLOBAL_SEARCHES,
  DEEP_PLAYLIST_LIMIT,
  MAX_GLOBAL_SEARCHES,
  PLAYLIST_DETECTION_COOLDOWN_MS,
  MAX_GLOBAL_SEARCHES_WITH_CHANNEL,
  MAX_COMMENT_SEED_VIDEOS,
  MAX_COMMENT_LINKED_CANDIDATES,
  MAX_PLAYLIST_ITEMS,
  MAX_RECENT_CHANNEL_CANDIDATES,
  MAX_TOTAL_CANDIDATES,
  SERIES_UPDATE_DESCRIPTION_MATCH_BONUS,
  SERIES_UPDATE_DESCRIPTION_OVERLAP,
  SERIES_UPDATE_DESCRIPTION_RELEVANT_BONUS,
  SERIES_UPDATE_COMMENT_BONUS,
  SERIES_UPDATE_LEARNING_BONUS_MIN,
  SERIES_UPDATE_SIGNATURE_BONUS,
  SERIES_UPDATE_TITLE_OVERLAP,
  SERIES_UPDATE_TITLE_OVERLAP_SAME_CHANNEL,
  SERIES_UPDATE_TITLE_SHARED_SAME_CHANNEL
} from '@/features/discovery/services/constants'

function videoTitles(video: VideoMeta): string[] {
  return video.originalTitle ? [video.title, video.originalTitle] : [video.title]
}

function getTargetPartNumbers(knownPartNumbers: number[]): number[] {
  if (knownPartNumbers.length === 0) return []
  const unique = [...new Set(knownPartNumbers.filter((value) => Number.isFinite(value)))].sort(
    (a, b) => a - b
  )
  if (unique.length === 0) return []
  const max = unique[unique.length - 1]
  const min = unique[0]
  const targets = [max + 1]
  for (let value = min; value < max && targets.length < 3; value += 1) {
    if (!unique.includes(value)) targets.push(value)
  }
  return targets
}

function isPlausibleContinuationNumber(
  partNumber: number,
  knownPartNumbers: number[]
): boolean {
  if (knownPartNumbers.length === 0) return false
  const unique = new Set(knownPartNumbers)
  if (unique.has(partNumber)) return false
  const max = Math.max(...unique)
  const min = Math.min(...unique)
  if (partNumber === max + 1) return true
  if (partNumber > min && partNumber < max) return true
  return partNumber > max && partNumber <= max + 3
}

async function collectCommentCandidates(
  parts: Part[],
  apiKey: string,
  channelId: string | undefined
): Promise<{ linkedIds: Set<string>; videos: VideoMeta[] }> {
  const seeds = [...parts]
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .slice(0, MAX_COMMENT_SEED_VIDEOS)
    .map((part) => part.videoId)

  const comments = await Promise.all(
    seeds.map(async (videoId) => {
      try {
        return await fetchTopComment(videoId, apiKey)
      } catch (cause) {
        console.warn('[cdramalist]', cause)
        return undefined
      }
    })
  )
  const linkedIds = new Set(
    comments
      .flatMap((comment) => (comment ? extractVideoIdsFromText(comment) : []))
      .slice(0, MAX_COMMENT_LINKED_CANDIDATES)
  )
  if (linkedIds.size === 0) return { linkedIds, videos: [] }

  const details = await fetchVideosByIds([...linkedIds], apiKey).catch((cause) => {
    console.warn('[cdramalist]', cause)
    return new Map<string, VideoMeta>()
  })
  const videos = [...details.values()].filter(
    (video) =>
      (channelId && video.channelId === channelId) || hasSeasonMarker(video.title)
  )
  return { linkedIds: new Set(videos.map((video) => video.videoId)), videos }
}

interface DiscoverSeriesUpdatesOptions {
  maxGlobalSearches?: number
  deep?: boolean
}

async function detectSeriesPlaylistId(
  channelId: string,
  titles: string[],
  apiKey: string
): Promise<string | undefined> {
  const playlists = await fetchChannelPlaylists(channelId, apiKey).catch((cause) => {
    console.warn('[cdramalist]', cause)
    return []
  })
  let best: { playlistId: string; score: number } | undefined
  for (const playlist of playlists) {
    const similarity = Math.max(
      ...titles.map((title) => titleSimilarity(title, playlist.title))
    )
    if (similarity >= 0.6 && (!best || similarity > best.score)) {
      best = { playlistId: playlist.playlistId, score: similarity }
    }
  }
  return best?.playlistId
}

export async function discoverSeriesUpdates(
  series: Series,
  apiKey: string,
  semanticEndpoint?: string,
  options: DiscoverSeriesUpdatesOptions = {}
): Promise<SeriesUpdate> {
  if (series.parts.length === 0) {
    throw new YouTubeError(t('discovery.series_updates.no_reference_parts'))
  }

  const warnings: string[] = []
  let failed = false
  let failure: unknown
  let quotaExceeded = false
  let channelId = series.channelId
  let channelTitle = series.channelTitle
  let channelUrl = series.channelUrl

  if (!channelId) {
    try {
      const reference = await fetchVideoMeta(series.parts[0].videoId, apiKey)
      channelId = reference.channelId
      channelTitle = channelTitle || reference.channelTitle
      channelUrl = channelUrl ?? reference.channelUrl
    } catch (error) {
      console.warn('[cdramalist]', error)
      failed = true
      warnings.push(t('discovery.series_updates.channel_identification_failed'))
    }
  }

  const deep = options.deep === true
  const known = new Set(series.parts.map((part) => part.videoId))
  const discarded = new Set(series.discardedCandidates ?? [])
  const latestPublishedAt = series.parts
    .map((part) => part.publishedAt)
    .filter((value): value is string => Boolean(value))
    .reduce<string | undefined>(
      (latest, value) => (!latest || value > latest ? value : latest),
      undefined
    )
  const [uploads, referenceVideos] = await Promise.all([
    channelId
      ? fetchChannelUploads(
          channelId,
          apiKey,
          deep ? DEEP_CHANNEL_UPLOAD_LIMIT : MAX_PLAYLIST_ITEMS
        ).catch((cause) => {
          failed = true
          failure = cause
          warnings.push(t('discovery.series_updates.channel_uploads_failed'))
          return [] as VideoMeta[]
        })
      : Promise.resolve([] as VideoMeta[]),
    fetchVideosByIds([...known], apiKey).catch((cause) => {
      console.warn('[cdramalist]', cause)
      failed = true
      failure ??= cause
      warnings.push(t('discovery.series_updates.reference_videos_failed'))
      return new Map<string, VideoMeta>()
    })
  ])

  const parts = series.parts.map((part) => {
    const reference = referenceVideos.get(part.videoId)
    if (!reference) return part

    const title =
      reference.title && reference.title !== part.title ? reference.title : part.title
    const channelId = part.channelId ?? reference.channelId
    const channelTitle = part.channelTitle ?? reference.channelTitle
    const channelUrl = part.channelUrl ?? reference.channelUrl

    if (
      title === part.title &&
      channelId === part.channelId &&
      channelTitle === part.channelTitle &&
      channelUrl === part.channelUrl
    ) {
      return part
    }

    return { ...part, title, channelId, channelTitle, channelUrl }
  })
  const titlesUpdated = parts.some((part, index) => part !== series.parts[index])

  const descriptionTitles: string[] = []
  for (const part of parts) {
    const title = extractDescriptionTitle(referenceVideos.get(part.videoId)?.description)
    if (title) descriptionTitles.push(title)
  }

  for (const video of uploads) {
    if (!known.has(video.videoId)) continue
    const title = extractDescriptionTitle(video.description)
    if (title) descriptionTitles.push(title)
  }

  const descriptionReference = pickDescriptionReference(descriptionTitles)
  const manualAliases = uniqueTitles(series.aliases ?? [])
  let playlistId = series.playlistId
  const shouldDetectPlaylist =
    !playlistId &&
    channelId &&
    (deep ||
      !series.playlistCheckedAt ||
      Date.now() - series.playlistCheckedAt >= PLAYLIST_DETECTION_COOLDOWN_MS)
  if (shouldDetectPlaylist && channelId) {
    playlistId = await detectSeriesPlaylistId(
      channelId,
      [series.title, ...manualAliases, ...descriptionTitles, ...parts.map((part) => part.title)],
      apiKey
    )
  }
  const [synonyms, playlistVideos, commentCandidates] = await Promise.all([
    fetchSynonyms(
      pickSynonymWordsFromTexts([
        descriptionReference,
        series.title,
        ...manualAliases,
        ...descriptionTitles,
        ...parts.map((part) => part.title)
      ])
    ),
    playlistId
      ? fetchPlaylistVideos(playlistId, apiKey, DEEP_PLAYLIST_LIMIT).catch((cause) => {
          console.warn('[cdramalist]', cause)
          failed = true
          failure ??= cause
          warnings.push(t('discovery.series_updates.playlist_failed'))
          return [] as VideoMeta[]
        })
      : Promise.resolve([] as VideoMeta[]),
    collectCommentCandidates(parts, apiKey, channelId)
  ])
  const commentIds = new Set(
    [...commentCandidates.linkedIds].filter((id) => !known.has(id) && !discarded.has(id))
  )
  const signature = extractEmojiSignature([
    series.title,
    ...manualAliases,
    ...parts.map((part) => part.title)
  ])
  const aliases = buildSynonymAliases(synonyms)
  const originalTitles = [...referenceVideos.values(), ...uploads].map(
    (video) => video.originalTitle
  )
  const knownPartNumbers = parts
    .map((part) => part.partNumber)
    .filter((value): value is number => typeof value === 'number')
  const targetPartNumbers = getTargetPartNumbers(knownPartNumbers)
  const gapNumbers = new Set<number>()
  if (knownPartNumbers.length > 0) {
    const min = Math.min(...knownPartNumbers)
    const max = Math.max(...knownPartNumbers)
    const knownNumbers = new Set(knownPartNumbers)
    for (let value = min; value < max; value += 1) {
      if (!knownNumbers.has(value)) gapNumbers.add(value)
    }
  }
  const channelHasNewVideos = uploads.some(
    (video) => !known.has(video.videoId) && !discarded.has(video.videoId)
  )
  const playlistHasNewVideos = playlistVideos.some(
    (video) => !known.has(video.videoId) && !discarded.has(video.videoId)
  )
  const cheapResolved =
    playlistHasNewVideos ||
    commentCandidates.videos.some((video) => commentIds.has(video.videoId)) ||
    uploads.some((video) => {
      if (known.has(video.videoId) || discarded.has(video.videoId)) return false
      const info = detectPartFromTitles(video.originalTitle, video.title)
      return (
        (info.partNumber != null &&
          isPlausibleContinuationNumber(info.partNumber, knownPartNumbers)) ||
        (info.partNumber != null && gapNumbers.has(info.partNumber))
      )
    })

  const explicitBudget = options.maxGlobalSearches
  const maxGlobalSearches =
    explicitBudget === 0 || (explicitBudget === undefined && cheapResolved)
      ? 0
      : (explicitBudget ??
        (deep
          ? DEEP_MAX_GLOBAL_SEARCHES
          : channelHasNewVideos
            ? MAX_GLOBAL_SEARCHES_WITH_CHANNEL
            : MAX_GLOBAL_SEARCHES))

  let globalResults: VideoMeta[] = []
  if (maxGlobalSearches > 0) {
    const queries = buildSeriesUpdateQueries({
      title: series.title,
      manualAliases,
      descriptionTitles,
      descriptionReference,
      originalTitles,
      partTitles: series.parts.map((part) => part.title),
      synonyms,
      maxSearches: maxGlobalSearches,
      nextPartNumbers: targetPartNumbers
    })

    const publishedAfter =
      !deep && gapNumbers.size === 0 ? latestPublishedAt : undefined
    const searchOptions: SearchYouTubeVideosOptions = {
      ...(channelId ? { channelId } : {}),
      ...(publishedAfter ? { publishedAfter } : {}),
      ...(deep && channelId ? { order: 'date' as const } : {})
    }
    const searchOutcomes = await Promise.allSettled(
      queries.map((query) => searchYouTubeVideos(query, apiKey, searchOptions))
    )
    const seenGlobal = new Set<string>()
    let searchFailed = false
    for (const outcome of searchOutcomes) {
      if (outcome.status === 'rejected') {
        searchFailed = true
        failure ??= outcome.reason
        continue
      }
      for (const video of outcome.value) {
        if (seenGlobal.has(video.videoId)) continue
        seenGlobal.add(video.videoId)
        globalResults.push(video)
      }
    }
    if (searchFailed) {
      failed = true
      quotaExceeded = searchOutcomes.some(
        (outcome) =>
          outcome.status === 'rejected' &&
          outcome.reason instanceof YouTubeError &&
          outcome.reason.reason === 'quotaExceeded'
      )
      warnings.push(
        quotaExceeded
          ? t('discovery.series_updates.quota_exceeded')
          : t('discovery.series_updates.global_search_partial_failure')
      )
    }
  }

  if (
    uploads.length === 0 &&
    playlistVideos.length === 0 &&
    globalResults.length === 0 &&
    failed
  ) {
    if (failure instanceof YouTubeError) {
      throw new YouTubeError(failure.message, failure.reason)
    }
    if (failure instanceof Error && failure.message) {
      throw new YouTubeError(failure.message)
    }
    throw new YouTubeError(
      warnings.join(' ') || t('discovery.series_updates.full_search_failure_fallback')
    )
  }

  const references = uniqueTitles([
    series.title,
    ...manualAliases,
    ...descriptionTitles,
    ...parts.map((part) => part.title)
  ])
  const baseReferences = uniqueTitles([
    series.title,
    ...descriptionTitles,
    ...parts.map((part) => part.title)
  ])
  const referenceKeys = new Set(
    references.map((reference) => normalizedBaseTitle(reference)).filter(Boolean)
  )
  const referenceTokenCount = Math.max(
    1,
    ...baseReferences.map((reference) => tokenCount(reference))
  )
  const minShared = referenceTokenCount <= 2 ? 1 : 2
  const exactKeys = new Set(
    [series.title, ...manualAliases].map((title) => normalizedBaseTitle(title)).filter(Boolean)
  )
  const rankingContext = {
    knownDurations: parts
      .map((part) => part.durationSeconds)
      .filter((value): value is number => typeof value === 'number' && value > 0),
    knownPartNumbers: parts
      .map((part) => part.partNumber)
      .filter((value): value is number => typeof value === 'number'),
    knownPublishedAt: parts
      .map((part) => part.publishedAt)
      .filter((value): value is string => Boolean(value))
  }

  const byId = new Map<
    string,
    { video: VideoMeta; source: 'playlist' | 'channel' | 'search' | 'comment' }
  >()
  for (const video of globalResults) {
    byId.set(video.videoId, { video, source: 'search' })
  }
  for (const video of uploads) {
    byId.set(video.videoId, { video, source: 'channel' })
  }
  for (const video of playlistVideos) {
    byId.set(video.videoId, { video, source: 'playlist' })
  }
  for (const video of commentCandidates.videos) {
    if (commentIds.has(video.videoId)) byId.set(video.videoId, { video, source: 'comment' })
  }

  const added: Part[] = []
  let ranked: RankedCandidate[] = []
  const semanticPool: RankedCandidate[] = []
  const recentPool: RankedCandidate[] = []
  const recentChannelIds = new Set(
    uploads
      .filter((video) => !known.has(video.videoId))
      .slice(0, MAX_RECENT_CHANNEL_CANDIDATES)
      .map((video) => video.videoId)
  )

  for (const { video, source } of byId.values()) {
    if (known.has(video.videoId) || discarded.has(video.videoId)) continue

    const titles = videoTitles(video)
    const info = detectPartFromTitles(video.originalTitle, video.title)
    const isGapNumber = info.partNumber != null && gapNumbers.has(info.partNumber)
    const olderThanLatest =
      !deep &&
      Boolean(latestPublishedAt) &&
      Boolean(video.publishedAt) &&
      (video.publishedAt as string) < (latestPublishedAt as string)
    if (olderThanLatest && !isGapNumber && source === 'search') continue

    const descriptionTitle = extractDescriptionTitle(video.description)
    const descriptionKey = descriptionTitle ? normalizedBaseTitle(descriptionTitle) : ''
    const titleOverlap = Math.max(
      ...references.flatMap((reference) =>
        titles.map((title) => titleJaccard(reference, title, aliases))
      )
    )
    const titleShared = Math.max(
      ...references.flatMap((reference) =>
        titles.map((title) => sharedTokenCount(reference, title, aliases))
      )
    )
    const descriptionOverlap = descriptionTitle
      ? Math.max(
          ...references.map((reference) => titleJaccard(reference, descriptionTitle, aliases))
        )
      : 0
    const descriptionShared = descriptionTitle
      ? Math.max(
          ...references.map((reference) =>
            sharedTokenCount(reference, descriptionTitle, aliases)
          )
        )
      : 0
    const learningBonus = keywordConfidenceBonus(
      [...titles, ...(descriptionTitle ? [descriptionTitle] : [])],
      series.keywordConfidence
    )
    const overlap = Math.max(titleOverlap, descriptionOverlap)
    const shared = Math.max(titleShared, descriptionShared)
    const sameChannel = Boolean(channelId && video.channelId === channelId)

    if (titles.some((title) => exactKeys.has(normalizedBaseTitle(title)))) {
      added.push(toPart(video, info))
      continue
    }

    const descriptionMatch = Boolean(descriptionKey && referenceKeys.has(descriptionKey))
    const descriptionRelevant = Boolean(
      descriptionTitle &&
      (descriptionMatch ||
        (descriptionShared >= minShared &&
          descriptionOverlap >= SERIES_UPDATE_DESCRIPTION_OVERLAP) ||
        (learningBonus >= SERIES_UPDATE_LEARNING_BONUS_MIN && descriptionShared >= 1))
    )
    const titleRelevant =
      (titleShared >= minShared &&
        (titleOverlap >= SERIES_UPDATE_TITLE_OVERLAP ||
          (titleOverlap >= SERIES_UPDATE_TITLE_OVERLAP_SAME_CHANNEL &&
            (sameChannel || titleShared >= SERIES_UPDATE_TITLE_SHARED_SAME_CHANNEL)))) ||
      (learningBonus >= SERIES_UPDATE_LEARNING_BONUS_MIN && titleShared >= 1)
    const commentLinked = source === 'comment' || commentIds.has(video.videoId)
    const sharedEmoji = hasSharedEmoji(signature, titles)
    const nextPartNumber = Math.max(...knownPartNumbers, 0) + 1
    const newerThanKnown =
      !latestPublishedAt ||
      !video.publishedAt ||
      video.publishedAt > latestPublishedAt
    const channelContinuationRelevant =
      sameChannel &&
      info.partNumber != null &&
      isPlausibleContinuationNumber(info.partNumber, knownPartNumbers) &&
      (shared >= 1 ||
        overlap >= 0.12 ||
        learningBonus >= SERIES_UPDATE_LEARNING_BONUS_MIN ||
        (hasSeasonMarker(video.title) && sharedEmoji) ||
        (info.partNumber === nextPartNumber && newerThanKnown))
    const signatureRelevant =
      sameChannel &&
      sharedEmoji &&
      hasSeasonMarker(video.title) &&
      (knownPartNumbers.length === 0
        ? info.partNumber != null
        : info.partNumber != null &&
          isPlausibleContinuationNumber(info.partNumber, knownPartNumbers))
    const matchedBy: 'title' | 'description' =
      descriptionRelevant && (descriptionMatch || descriptionOverlap >= titleOverlap)
        ? 'description'
        : 'title'

    let score = candidateScore(
      info,
      overlap,
      shared,
      referenceTokenCount,
      sameChannel,
      learningBonus,
      {
        ...rankingContext,
        durationSeconds: video.durationSeconds,
        publishedAt: video.publishedAt
      }
    )
    if (commentLinked) score += SERIES_UPDATE_COMMENT_BONUS
    if (source === 'playlist') score += CANDIDATE_SCORE_PLAYLIST_BONUS
    else if (descriptionMatch) score += SERIES_UPDATE_DESCRIPTION_MATCH_BONUS
    else if (descriptionRelevant) score += SERIES_UPDATE_DESCRIPTION_RELEVANT_BONUS
    const accepted =
      commentLinked ||
      signatureRelevant ||
      source === 'playlist' ||
      descriptionRelevant ||
      titleRelevant ||
      channelContinuationRelevant
    if (accepted && (commentLinked || signatureRelevant) && sameChannel && sharedEmoji) {
      score += SERIES_UPDATE_SIGNATURE_BONUS
    }
    score = Math.min(100, score)

    const candidate: RankedCandidate = {
      video,
      info,
      source,
      score,
      descriptionTitle,
      matchedBy
    }

    if (!accepted) {
      if (semanticEndpoint) {
        if (info.partNumber != null || info.isFinal || descriptionTitle) {
          semanticPool.push(candidate)
        } else if (recentChannelIds.has(video.videoId)) {
          recentPool.push(candidate)
        }
      }
      continue
    }
    ranked.push(candidate)
  }

  const semanticResult = await analyzeSeriesUpdateSemantic({
    series,
    semanticEndpoint,
    ranked,
    semanticPool,
    recentPool,
    referenceVideos,
    manualAliases,
    channelTitle,
    parts
  })
  ranked = semanticResult.ranked
  warnings.push(...semanticResult.warnings)

  const detectedOriginCountry = detectOriginCountryFromMetadata({
    title: series.title,
    aliases: [...manualAliases, ...descriptionTitles],
    channelTitle,
    videos: [...referenceVideos.values()].slice(0, 5).map((video) => ({
      title: video.title,
      description: video.description,
      tags: video.tags,
      defaultLanguage: video.defaultLanguage
    }))
  })
  const originCountry =
    detectedOriginCountry !== 'unknown'
      ? detectedOriginCountry
      : (semanticResult.aiOriginCountry ?? 'unknown')

  const missingDurationIds = ranked
    .filter((entry) => entry.video.durationSeconds == null)
    .slice(0, MAX_TOTAL_CANDIDATES)
    .map((entry) => entry.video.videoId)
  if (missingDurationIds.length > 0) {
    const details = await fetchVideosByIds(missingDurationIds, apiKey).catch((cause) => {
      console.warn('[cdramalist]', cause)
      return new Map<string, VideoMeta>()
    })
    ranked = ranked.map((entry) => ({
      ...entry,
      video: {
        ...entry.video,
        durationSeconds:
          entry.video.durationSeconds ?? details.get(entry.video.videoId)?.durationSeconds
      }
    }))
  }

  ranked.sort((a, b) => b.score - a.score)
  const candidates = ranked
    .slice(0, MAX_TOTAL_CANDIDATES)
    .map((entry) =>
      toCandidate(
        entry.video,
        entry.info,
        entry.source,
        entry.score,
        entry.descriptionTitle,
        entry.matchedBy
      )
    )

  if (ranked.length > MAX_TOTAL_CANDIDATES) {
    warnings.push(
      t('discovery.series_updates.candidates_truncated', {
        max: MAX_TOTAL_CANDIDATES,
        total: ranked.length
      })
    )
  }

  return {
    parts: sortParts([...parts, ...added]),
    titlesUpdated,
    added,
    candidates,
    totalCandidates: ranked.length,
    channelId,
    channelTitle: channelTitle || undefined,
    channelUrl,
    playlistId,
    playlistCheckedAt: shouldDetectPlaylist ? Date.now() : undefined,
    semanticFingerprint: semanticResult.semanticFingerprint,
    originCountry,
    warnings,
    quotaExceeded
  }
}
