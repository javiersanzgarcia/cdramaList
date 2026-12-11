export interface FavoritesRefreshResult {
  updated: number
  failed: number
  warnings: string[]
  syncFailed: boolean
  skipped: number
  remaining: number
}

export interface FavoritesMessage {
  kind: 'info' | 'error'
  text: string
}
