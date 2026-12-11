import type { ChapterCandidate } from '@/features/discovery/types'
import type { Dispatch, SetStateAction } from 'react'
import type { PlayerState } from '@/types/app'
import type { DriveSync } from '@/features/sync/types'
import type { Tag } from '@/features/tags/types'

export type SeriesStatus = 'watching' | 'planned' | 'completed'

export type Filter = 'all' | SeriesStatus | 'favorites' | 'superfavorites'

export type SeriesSort = 'recent' | 'created' | 'title' | 'progress' | 'favorites'

export type SeriesOriginCountry =
  'CN' | 'KR' | 'JP' | 'TH' | 'TR' | 'PH' | 'TW' | 'other' | 'unknown'

/**
 * Última posición reproducida de una parte. La marca de tiempo permite quedarse
 * con el avance más reciente cuando dos dispositivos sincronizan la misma parte.
 */
export interface PlaybackPosition {
  seconds: number
  updatedAt: number
}

export interface Part {
  videoId: string
  title: string
  description?: string
  partNumber?: number
  totalParts?: number
  sortOrder?: number
  isFinal?: boolean
  durationSeconds?: number
  publishedAt?: string
  thumbnail?: string
  channelId?: string
  channelTitle?: string
  channelUrl?: string
  unavailable?: boolean
  addedAt: number
  playback?: PlaybackPosition
}

export interface PartInfo {
  partNumber?: number
  totalParts?: number
  isFinal: boolean
}

export interface PartMetaPatch {
  description?: string
  durationSeconds?: number
  channelId?: string
  channelTitle?: string
  channelUrl?: string
}

export interface SeriesChannel {
  channelId?: string
  channelTitle: string
  channelUrl?: string
  parts: number
}

export interface SemanticFingerprint {
  genres: string[]
  tropes: string[]
  roles: string[]
  settings: string[]
  plotElements: string[]
}

export interface Series {
  id: string
  title: string
  aliases: string[]
  originCountry?: SeriesOriginCountry
  originCountryManual?: boolean
  keywordConfidence?: Record<string, number>
  semanticFingerprint?: SemanticFingerprint
  channelId?: string
  channelTitle: string
  channelUrl?: string
  thumbnail?: string
  parts: Part[]
  watched: string[]
  favorite: boolean
  /**
   * Superfavorita: se revisa siempre en «Actualizar todas las favoritas», sin
   * esperar el periodo de 48 horas. Solo puede estar activa si `favorite` lo
   * está; al quitar la favorita se desactiva.
   */
  superFavorite?: boolean
  tagIds?: string[]
  /**
   * Estado elegido manualmente. Manda sobre el automático mientras no
   * contradiga al progreso: una serie con todas las partes vistas se muestra
   * siempre como «completed». Si no existe, el estado se deduce del progreso
   * (o «planned» si la serie no tiene actividad).
   */
  status?: SeriesStatus
  /**
   * Vídeos descartados a mano: no se vuelven a sugerir en las búsquedas.
   */
  discardedCandidates?: string[]
  /**
   * Lápidas de partes: id del vídeo quitado a mano y momento del borrado. Hace
   * falta el instante (y no solo el id) para distinguir una parte borrada de
   * otra reañadida después: si `addedAt` de la parte es posterior, la lápida ya
   * no aplica. Al reañadir una parte se borra su entrada.
   */
  removedParts?: Record<string, number>
  createdAt: number
  updatedAt: number
  lastOpenedAt?: number
  /**
   * Última vez que se buscó esta serie desde «Actualizar todas las favoritas».
   * La actualización individual la ignora: sirve solo para no repetir favoritas
   * ya revisadas en el lote masivo.
   */
  lastFavoritesRefreshAt?: number
  /**
   * Marca de borrado. La serie se oculta en la app pero se conserva para
   * propagar el borrado al sincronizar: sin esta lápida, otro dispositivo
   * volvería a subirla a Google Drive.
   */
  deletedAt?: number
}

export interface SeriesDraft {
  title: string
  channelId?: string
  channelTitle: string
  channelUrl?: string
  thumbnail?: string
  parts: Part[]
  candidates?: ChapterCandidate[]
  source: 'playlist' | 'search' | 'manual'
  existingSeriesId?: string
  warnings: string[]
  selectedIds: string[]
}

export interface CandidateMessage {
  kind: 'ok' | 'error'
  text: string
}

export interface UseSeriesActionsOptions {
  series: Series[]
  setSeries: Dispatch<SetStateAction<Series[]>>
  tags: Tag[]
  apiKey: string
  semanticEndpoint: string
  drive: Pick<DriveSync, 'connected' | 'syncNow'>
  setSelectedSeriesId: Dispatch<SetStateAction<string | null>>
  setPlayer: Dispatch<SetStateAction<PlayerState | null>>
  setAddTargetId: Dispatch<SetStateAction<string | null>>
  setAddOpen: Dispatch<SetStateAction<boolean>>
}

export interface RefreshFavoritesResult {
  updatedIds: string[]
  candidatesById: Record<string, ChapterCandidate[]>
  failed: number
  warnings: string[]
  syncFailed: boolean
  /** Favoritas omitidas por haberse buscado hace menos de 48 horas. */
  skipped: number
  remaining: number
}
