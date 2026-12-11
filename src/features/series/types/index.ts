import type { ChapterCandidate } from '@/features/discovery/types'
import type { Dispatch, SetStateAction } from 'react'
import type { PlayerState } from '@/types/app'
import type { DriveSync } from '@/features/sync/types'
import type { Tag } from '@/features/tags/types'

export type SeriesStatus = 'watching' | 'planned' | 'completed'

export type Filter = 'all' | SeriesStatus | 'favorites' | 'superfavorites'

/** Criterio de ordenación de «Mi lista». */
export type SeriesSort = 'recent' | 'created' | 'title' | 'progress' | 'favorites'

/** País de origen de la serie. `unknown` se usa cuando no hay una señal fiable. */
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
  /** Canal del que procede este vídeo; puede diferir del canal principal. */
  channelId?: string
  channelTitle?: string
  channelUrl?: string
  /** Marcada cuando YouTube confirma que el vídeo ya no está disponible. */
  unavailable?: boolean
  addedAt: number
  /** Punto desde el que reanudar esta parte; se borra al marcarla como vista. */
  playback?: PlaybackPosition
}

/** Información de parte detectada en el título de un vídeo. */
export interface PartInfo {
  partNumber?: number
  totalParts?: number
  isFinal: boolean
}

/** Metadatos de vídeo que se pueden aplicar a una parte. */
export interface PartMetaPatch {
  description?: string
  durationSeconds?: number
  channelId?: string
  channelTitle?: string
  channelUrl?: string
}

/** Canal agrupado a partir de las partes de una serie. */
export interface SeriesChannel {
  channelId?: string
  channelTitle: string
  channelUrl?: string
  /** Número de capítulos de la serie subidos por este canal. */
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
  /** Otros títulos con los que se publica la misma historia. */
  aliases: string[]
  /** País de origen detectado o elegido manualmente. */
  originCountry?: SeriesOriginCountry
  /** El país fue elegido a mano: la detección automática no debe pisarlo. */
  originCountryManual?: boolean
  /** Confianza acumulada en palabras de capítulos aceptados manualmente. */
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
  /** Etiquetas globales asignadas a la serie (referencias por id). */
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

/** Aviso mostrado al revisar los candidatos de una serie. */
export interface CandidateMessage {
  kind: 'ok' | 'error'
  text: string
}

/** Opciones con las que se construye el hook de acciones de series. */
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

/** Resumen de una actualización masiva de favoritas. */
export interface RefreshFavoritesResult {
  updatedIds: string[]
  candidatesById: Record<string, ChapterCandidate[]>
  failed: number
  warnings: string[]
  syncFailed: boolean
  /** Favoritas omitidas por haberse buscado hace menos de 48 horas. */
  skipped: number
  /** Favoritas que quedan pendientes para la siguiente pulsación. */
  remaining: number
}
