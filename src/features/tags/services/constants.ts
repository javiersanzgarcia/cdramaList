import { DAY_MS } from '@/utils/constants'

export const DELETED_TAG_TTL = 30 * DAY_MS

/** Longitud máxima del nombre de una etiqueta. */
export const MAX_TAG_NAME_LENGTH = 32

/** Longitud mínima para autoetiquetar nombres con símbolos (la coincidencia alfanumérica usa límites de palabra). */
export const AUTO_TAG_MIN_NAME_LENGTH = 3
