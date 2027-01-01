import { normalizeCollections } from '@/features/library/services/collections'
import { getYouTubeUsage, normalizeYouTubeUsage } from '@/features/discovery/services/youtubeUsage'
import { isSeries, normalizeSeries } from '@/features/series/services/series'
import { normalizeTags, pruneDeletedTags } from '@/features/tags/services/tags'
import { APP_NAME, DRIVE_SNAPSHOT_FILE } from '@/utils/constants'
import { t } from '@/i18n'
import {
  DRIVE_API_BASE,
  DRIVE_FILE_PAGE_SIZE,
  DRIVE_LEGACY_SNAPSHOT_VERSION,
  DRIVE_SNAPSHOT_VERSION,
  DRIVE_UPLOAD_API_BASE
} from '@/features/sync/services/constants'

import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { SeriesCollection } from '@/features/library/types'
import type { DriveErrorCode, DriveSnapshot, SnapshotPayload } from '@/features/sync/types'
import type { YouTubeUsage } from '@/features/discovery/types'

export class DriveError extends Error {
  code?: DriveErrorCode

  constructor(message: string, code?: DriveErrorCode) {
    super(message)
    this.name = 'DriveError'
    this.code = code
  }
}

interface DriveFile {
  id: string
  name?: string
  modifiedTime?: string
}

async function driveError(response: Response): Promise<DriveError> {
  let message = `Google Drive respondió con el código ${response.status}.`

  try {
    const body = (await response.json()) as {
      error?: { message?: string }
    }
    if (body.error?.message) message = body.error.message
  } catch (error) {
    console.warn('[cdramalist]', error)
  }

  if (response.status === 401) {
    return new DriveError(t('sync.error.auth_expired'), 'auth')
  }

  if (response.status === 403) {
    return new DriveError(t('sync.error.permission_denied'), 'permission')
  }

  if (response.status === 404) {
    return new DriveError(t('sync.error.file_not_found'), 'notfound')
  }

  return new DriveError(message)
}

async function driveFetch(url: string, token: string, init?: RequestInit): Promise<Response> {
  let response: Response

  try {
    response = await fetch(url, {
      ...init,
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init?.headers ?? {})
      }
    })
  } catch (error) {
    console.warn('[cdramalist]', error)
    throw new DriveError(t('sync.error.network'), 'network')
  }

  if (!response.ok) throw await driveError(response)
  return response
}

async function findDriveFile(token: string): Promise<DriveFile | null> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    fields: 'files(id,name,modifiedTime)',
    pageSize: String(DRIVE_FILE_PAGE_SIZE),
    q: `name = '${DRIVE_SNAPSHOT_FILE}' and trashed = false`
  })

  const response = await driveFetch(`${DRIVE_API_BASE}/files?${params.toString()}`, token)
  const data = (await response.json()) as { files?: DriveFile[] }

  const files = (data.files ?? []).filter((file) => file.name === DRIVE_SNAPSHOT_FILE)
  files.sort((left, right) =>
    (right.modifiedTime ?? '').localeCompare(left.modifiedTime ?? '')
  )

  return files[0] ?? null
}

function canonicalSnapshotRecord(payload: SnapshotPayload) {
  return {
    app: payload.app,
    version: payload.version,
    exportedAt: payload.exportedAt,
    series: payload.series,
    tags: payload.tags,
    collections: payload.collections ?? [],
    ...(payload.youtubeUsage ? { youtubeUsage: payload.youtubeUsage } : {})
  }
}

export async function buildSnapshot(
  series: Series[],
  tags: Tag[] = [],
  collections: SeriesCollection[] = [],
  youtubeUsage: YouTubeUsage = getYouTubeUsage()
): Promise<SnapshotPayload> {
  const payload: SnapshotPayload = {
    app: APP_NAME,
    version: DRIVE_SNAPSHOT_VERSION,
    exportedAt: new Date().toISOString(),
    series,
    tags,
    collections,
    youtubeUsage
  }
  const canonical = JSON.stringify(canonicalSnapshotRecord(payload))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical))
  payload.integrity = {
    algorithm: 'sha256',
    hash: Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, '0')
    ).join('')
  }
  return payload
}

export async function snapshotIntegrityMatches(
  payload: SnapshotPayload,
  expectedHash?: string
): Promise<boolean> {
  const hashToCompare = expectedHash ?? payload.integrity?.hash
  if (!hashToCompare || payload.integrity?.algorithm !== 'sha256') return false
  const canonical = JSON.stringify(canonicalSnapshotRecord(payload))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical))
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('')
  return hash === hashToCompare
}

export async function parseSnapshot(value: unknown): Promise<{
  series: Series[]
  tags: Tag[]
  collections: SeriesCollection[]
  youtubeUsage?: YouTubeUsage
  exportedAt?: string
} | null> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null

  const record = value as Record<string, unknown>
  if (record.app !== APP_NAME || !Array.isArray(record.series)) return null
  const version = record.version
  const legacy = version === DRIVE_LEGACY_SNAPSHOT_VERSION
  if (version !== DRIVE_SNAPSHOT_VERSION && !legacy) return null

  if (legacy) {
    if (record.integrity) return null
  } else {
    const integrity = record.integrity as SnapshotPayload['integrity']
    const base = {
      app: record.app,
      version: record.version,
      exportedAt: record.exportedAt,
      series: record.series,
      tags: record.tags,
      collections: record.collections ?? []
    }
    const hashed = {
      ...base,
      ...(record.youtubeUsage ? { youtubeUsage: record.youtubeUsage } : {}),
      integrity
    } as SnapshotPayload
    const ok =
      (await snapshotIntegrityMatches(hashed)) ||
      (record.youtubeUsage
        ? await snapshotIntegrityMatches({ ...base, integrity } as SnapshotPayload)
        : false)
    if (!ok) return null
  }

  return {
    series: record.series.filter(isSeries).map(normalizeSeries),
    tags: pruneDeletedTags(normalizeTags(record.tags)),
    collections: normalizeCollections(record.collections),
    youtubeUsage: normalizeYouTubeUsage(record.youtubeUsage),
    exportedAt: typeof record.exportedAt === 'string' ? record.exportedAt : undefined
  }
}

export async function pullFromDrive(token: string): Promise<DriveSnapshot | null> {
  const file = await findDriveFile(token)
  if (!file) return null

  let response: Response

  try {
    response = await driveFetch(`${DRIVE_API_BASE}/files/${file.id}?alt=media`, token)
  } catch (error) {
    if (error instanceof DriveError && error.code === 'notfound') return null
    throw error
  }

  let raw: unknown

  try {
    raw = await response.json()
  } catch (error) {
    console.warn('[cdramalist]', error)
    throw new DriveError(t('sync.error.invalid_json'), 'format')
  }

  const parsed = await parseSnapshot(raw)

  if (!parsed) {
    throw new DriveError(t('sync.error.invalid_snapshot_format'), 'format')
  }

  return {
    fileId: file.id,
    series: parsed.series,
    tags: parsed.tags,
    collections: parsed.collections,
    youtubeUsage: parsed.youtubeUsage,
    exportedAt: parsed.exportedAt
  }
}

export async function pushToDrive(
  token: string,
  series: Series[],
  tags: Tag[] = [],
  fileId?: string | null,
  collections: SeriesCollection[] = [],
  retried = false,
  youtubeUsage: YouTubeUsage = getYouTubeUsage()
): Promise<string> {
  let id = fileId ?? null

  if (!id) {
    const existing = await findDriveFile(token)
    id = existing?.id ?? null
  }

  if (!id) {
    const createResponse = await driveFetch(`${DRIVE_API_BASE}/files?fields=id`, token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: DRIVE_SNAPSHOT_FILE,
        parents: ['appDataFolder']
      })
    })

    const created = (await createResponse.json()) as { id?: string }

    if (!created.id) {
      throw new DriveError(t('sync.error.missing_file_id'), 'format')
    }

    id = created.id
  }

  try {
    await driveFetch(`${DRIVE_UPLOAD_API_BASE}/files/${id}?uploadType=media`, token, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(await buildSnapshot(series, tags, collections, youtubeUsage))
    })
  } catch (error) {
    if (error instanceof DriveError && error.code === 'notfound' && !retried) {
      return pushToDrive(token, series, tags, null, collections, true, youtubeUsage)
    }
    throw error
  }

  return id
}

function canonicalSeries(series: Series) {
  return {
    id: series.id,
    title: series.title,
    aliases: [...(series.aliases ?? [])],
    originCountry: series.originCountry ?? null,
    originCountryManual: series.originCountryManual === true,
    keywordConfidence: Object.fromEntries(
      Object.entries(series.keywordConfidence ?? {}).sort(([a], [b]) => a.localeCompare(b))
    ),
    semanticFingerprint: series.semanticFingerprint
      ? {
          genres: [...series.semanticFingerprint.genres].sort(),
          tropes: [...series.semanticFingerprint.tropes].sort(),
          roles: [...series.semanticFingerprint.roles].sort(),
          settings: [...series.semanticFingerprint.settings].sort(),
          plotElements: [...series.semanticFingerprint.plotElements].sort()
        }
      : null,
    channelId: series.channelId ?? null,
    channelTitle: series.channelTitle,
    channelUrl: series.channelUrl ?? null,
    thumbnail: series.thumbnail ?? null,
    favorite: series.favorite,
    superFavorite: series.superFavorite === true,
    tagIds: [...(series.tagIds ?? [])].sort(),
    status: series.status ?? null,
    discardedCandidates: [...(series.discardedCandidates ?? [])].sort(),
    removedParts: Object.fromEntries(
      Object.entries(series.removedParts ?? {}).sort(([a], [b]) => a.localeCompare(b))
    ),
    createdAt: series.createdAt,
    updatedAt: series.updatedAt,
    lastOpenedAt: series.lastOpenedAt ?? null,
    lastFavoritesRefreshAt: series.lastFavoritesRefreshAt ?? null,
    deletedAt: series.deletedAt ?? null,
    watched: [...series.watched].sort(),
    parts: series.parts
      .map((part) => ({
        videoId: part.videoId,
        title: part.title,
        description: part.description ?? null,
        partNumber: part.partNumber ?? null,
        totalParts: part.totalParts ?? null,
        sortOrder: part.sortOrder ?? null,
        isFinal: Boolean(part.isFinal),
        durationSeconds: part.durationSeconds ?? null,
        publishedAt: part.publishedAt ?? null,
        thumbnail: part.thumbnail ?? null,
        channelId: part.channelId ?? null,
        channelTitle: part.channelTitle ?? null,
        channelUrl: part.channelUrl ?? null,
        playback: part.playback
          ? { seconds: part.playback.seconds, updatedAt: part.playback.updatedAt }
          : null,
        addedAt: part.addedAt
      }))
      .sort((a, b) => a.videoId.localeCompare(b.videoId))
  }
}

function canonicalTag(tag: Tag) {
  return {
    id: tag.id,
    name: tag.name,
    createdAt: tag.createdAt,
    updatedAt: tag.updatedAt,
    deletedAt: tag.deletedAt ?? null
  }
}

function canonicalCollection(collection: SeriesCollection) {
  return {
    id: collection.id,
    name: collection.name,
    seriesIds: [...collection.seriesIds].sort(),
    createdAt: collection.createdAt,
    updatedAt: collection.updatedAt,
    deletedAt: collection.deletedAt ?? null
  }
}

export function syncSignature(
  series: Series[],
  tags: Tag[] = [],
  collections: SeriesCollection[] = []
): string {
  return JSON.stringify({
    series: series.map(canonicalSeries).sort((left, right) => left.id.localeCompare(right.id)),
    tags: tags.map(canonicalTag).sort((left, right) => left.id.localeCompare(right.id)),
    collections: collections
      .map(canonicalCollection)
      .sort((left, right) => left.id.localeCompare(right.id))
  })
}
