import { DAY_MS } from '@/utils/constants'

export const DELETED_SERIES_TTL = 30 * DAY_MS

/**
 * Tiempo mínimo entre búsquedas de una misma favorita desde «Actualizar todas
 * las favoritas». Cada búsqueda global cuesta 100 unidades de cuota.
 */
export const FAVORITES_REFRESH_COOLDOWN_MS = 2 * DAY_MS
/** Favoritas revisadas como máximo en cada pulsación del botón masivo. */
export const FAVORITES_REFRESH_MAX_SERIES = 12

/** Límite de alias por serie (editor manual y aprendizaje automático). */
export const MAX_SERIES_ALIASES = 12

export const MAX_KEYWORD_CONFIDENCE_ENTRIES = 100
export const MAX_KEYWORD_CONFIDENCE = 5

/** Longitudes mínima y máxima de un alias. */
export const MIN_ALIAS_LENGTH = 2
export const MAX_ALIAS_LENGTH = 120
/** Longitud máxima de la descripción de una parte que se persiste. */
export const MAX_PART_DESCRIPTION_LENGTH = 5_000
/** Longitud máxima de la nota personal de una serie. */
export const MAX_SERIES_NOTE_LENGTH = 500
/** Puntuación máxima permitida para una serie. */
export const MAX_SERIES_RATING = 5
/** Tope de la posición guardada de un vídeo (un día entero). */
export const MAX_PLAYBACK_POSITION_SECONDS = 86_400
export const MIN_SERIES_TITLE_LENGTH = 2

export const SERIES_MATCH_MIN_SIMILARITY = 0.6
export const SERIES_MATCH_SAME_CHANNEL_SIMILARITY = 0.75

export const MAX_TITLE_QUERY_WORDS = 10
export const MAX_TITLE_QUERY_LENGTH = 100

export const KEYWORD_BONUS_PER_WORD = 3
export const KEYWORD_BONUS_MULTIPLIER = 2
export const MAX_KEYWORD_BONUS = 12
