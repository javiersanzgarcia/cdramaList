/** Resumen de una actualización masiva de favoritas. */
export interface FavoritesRefreshResult {
  updated: number
  failed: number
  warnings: string[]
  syncFailed: boolean
  skipped: number
  remaining: number
}

/** Aviso mostrado tras actualizar las favoritas. */
export interface FavoritesMessage {
  kind: 'info' | 'error'
  text: string
}
