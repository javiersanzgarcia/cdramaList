import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { DriveErrorCode, DriveSnapshot, SnapshotPayload } from '@/features/sync/types'
import { isSeries, normalizeSeries } from '@/features/series/services/series'
import { normalizeTags, pruneDeletedTags } from '@/features/tags/services/tags'
import { APP_NAME, DRIVE_SNAPSHOT_FILE } from '@/utils/constants'
import {
  DRIVE_API_BASE,
  DRIVE_FILE_PAGE_SIZE,
  DRIVE_SNAPSHOT_VERSION,
  DRIVE_UPLOAD_API_BASE
} from '@/features/sync/services/constants'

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
  } catch {
    // La respuesta no era JSON; usamos el mensaje genérico.
  }

  if (response.status === 401) {
    return new DriveError(
      'La sesión de Google ha caducado. Vuelve a conectar con Google Drive.',
      'auth'
    )
  }

  if (response.status === 403) {
    return new DriveError(
      'Google Drive no ha autorizado el acceso. Comprueba que la API de Drive está activada y que concediste el permiso drive.appdata.',
      'permission'
    )
  }

  if (response.status === 404) {
    return new DriveError(
      'No se encontró el archivo de sincronización en Google Drive.',
      'notfound'
    )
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
  } catch {
    throw new DriveError(
      'No se pudo conectar con Google Drive. Revisa tu conexión.',
      'network'
    )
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

  // Si quedan archivos duplicados, se usa el más reciente por `modifiedTime`.
  const files = (data.files ?? []).filter((file) => file.name === DRIVE_SNAPSHOT_FILE)
  files.sort((left, right) =>
    (right.modifiedTime ?? '').localeCompare(left.modifiedTime ?? '')
  )

  return files[0] ?? null
}

export function buildSnapshot(series: Series[], tags: Tag[] = []): SnapshotPayload {
  return {
    app: APP_NAME,
    version: DRIVE_SNAPSHOT_VERSION,
    exportedAt: new Date().toISOString(),
    series,
    tags
  }
}

export function parseSnapshot(
  value: unknown
): { series: Series[]; tags: Tag[]; exportedAt?: string } | null {
  // Se exige el identificador de la app para no aceptar cualquier JSON que
  // contenga una lista «series» (archivos ajenos o corruptos).
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null

  const record = value as Record<string, unknown>
  if (record.app !== APP_NAME || !Array.isArray(record.series)) return null

  return {
    series: record.series.filter(isSeries).map(normalizeSeries),
    // Los JSON anteriores a las etiquetas no las incluyen: se leen como vacías.
    tags: pruneDeletedTags(normalizeTags(record.tags)),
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
  } catch {
    throw new DriveError('El archivo de Google Drive no contiene JSON válido.', 'format')
  }

  const parsed = parseSnapshot(raw)

  if (!parsed) {
    throw new DriveError(
      'El archivo de Google Drive no tiene el formato de CdramaList.',
      'format'
    )
  }

  return {
    fileId: file.id,
    series: parsed.series,
    tags: parsed.tags,
    exportedAt: parsed.exportedAt
  }
}

export async function pushToDrive(
  token: string,
  series: Series[],
  tags: Tag[] = [],
  fileId?: string | null,
  retried = false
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
      throw new DriveError('Google Drive no devolvió el identificador del archivo.', 'format')
    }

    id = created.id
  }

  try {
    await driveFetch(`${DRIVE_UPLOAD_API_BASE}/files/${id}?uploadType=media`, token, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildSnapshot(series, tags))
    })
  } catch (error) {
    // El archivo pudo borrarse entre la lectura y la escritura: se recrea.
    if (error instanceof DriveError && error.code === 'notfound' && !retried) {
      return pushToDrive(token, series, tags, null, true)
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

/**
 * Firma estable del contenido sincronizable: incluye todos los campos que se
 * guardan en Drive (alias, confianza de palabras, huella semántica, orden y
 * descripción de las partes, última apertura…). Así cualquier edición cambia la
 * firma y el archivo de Drive se actualiza, aunque no cambie `updatedAt`.
 */
export function syncSignature(series: Series[], tags: Tag[] = []): string {
  return JSON.stringify({
    series: series.map(canonicalSeries).sort((left, right) => left.id.localeCompare(right.id)),
    tags: tags.map(canonicalTag).sort((left, right) => left.id.localeCompare(right.id))
  })
}
