export const APP_NAME = 'cdramalist'

export const UI_LABELS = {
  addSeries: 'Añadir serie',
  emptyList: 'Tu lista está vacía',
  close: 'Cerrar',
  newTag: 'Nueva etiqueta',
  favorites: 'Favoritas'
} as const

/** Milisegundos de un día. Base de todos los TTL expresados en días. */
export const DAY_MS = 24 * 60 * 60 * 1000

export const STORE_KEY = `${APP_NAME}:zustand`

export const DRIVE_SNAPSHOT_FILE = `${APP_NAME}.json`

export const BUSY_HISTORY_KEY = `${APP_NAME}Busy`
