/**
 * Constantes transversales a toda la aplicación: identidad, claves de
 * almacenamiento y unidades de tiempo compartidas por varios features.
 */

export const APP_NAME = 'cdramalist'

/** Milisegundos de un día. Base de todos los TTL expresados en días. */
export const DAY_MS = 24 * 60 * 60 * 1000

export const STORE_KEY = `${APP_NAME}:zustand`

export const DRIVE_TOKEN_STORAGE_KEY = `${APP_NAME}:driveToken`

export const DRIVE_SNAPSHOT_FILE = `${APP_NAME}.json`

/**
 * Clave del estado de guardia del historial mientras hay una operación en
 * curso. Impide salir de la app con el botón «atrás» durante una actualización.
 */
export const BUSY_HISTORY_KEY = `${APP_NAME}Busy`
