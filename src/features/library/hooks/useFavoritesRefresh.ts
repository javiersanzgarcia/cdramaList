import { useState } from 'react'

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

interface UseFavoritesRefreshOptions {
  onRefreshFavorites: () => Promise<FavoritesRefreshResult>
}

export function useFavoritesRefresh({ onRefreshFavorites }: UseFavoritesRefreshOptions) {
  const [favoritesBusy, setFavoritesBusy] = useState(false)
  const [favoritesMessage, setFavoritesMessage] = useState<FavoritesMessage | null>(null)

  async function handleRefreshFavorites() {
    if (favoritesBusy) return

    setFavoritesBusy(true)
    setFavoritesMessage(null)

    try {
      const result = await onRefreshFavorites()

      // Con novedades la ficha se abre sola; solo se muestra el aviso si no hay
      // ninguna o si hubo problemas que el usuario deba conocer (avisos de la
      // búsqueda o fallo al sincronizar con Drive).
      const hasNotices =
        result.warnings.length > 0 ||
        result.syncFailed ||
        result.skipped > 0 ||
        result.remaining > 0
      if (result.updated > 0 && !hasNotices) return

      const lines: string[] = []
      if (result.updated > 0) {
        lines.push(
          `Novedades en ${result.updated} ${result.updated === 1 ? 'serie' : 'series'}.`
        )
      } else if (result.failed > 0) {
        lines.push(
          `No se ${result.failed === 1 ? 'pudo revisar 1 serie' : `pudieron revisar ${result.failed} series`}. Ninguna tiene novedades.`
        )
      } else {
        lines.push('No hay capítulos nuevos ni candidatos en tus favoritas.')
      }
      if (result.skipped > 0) {
        lines.push(
          `Se omitieron ${result.skipped} ${result.skipped === 1 ? 'favorita ya revisada recientemente' : 'favoritas ya revisadas recientemente'}.`
        )
      }
      if (result.remaining > 0) {
        lines.push(
          `Quedan ${result.remaining} ${result.remaining === 1 ? 'favorita pendiente' : 'favoritas pendientes'} para la próxima pulsación.`
        )
      }
      if (result.syncFailed) {
        lines.push('No se pudo sincronizar con Google Drive.')
      }
      lines.push(...result.warnings)

      setFavoritesMessage({
        kind: result.failed > 0 || result.syncFailed ? 'error' : 'info',
        text: lines.join(' ')
      })
    } catch (caught) {
      setFavoritesMessage({
        kind: 'error',
        text:
          caught instanceof Error
            ? caught.message
            : 'No se pudieron actualizar las favoritas. Inténtalo de nuevo.'
      })
    } finally {
      setFavoritesBusy(false)
    }
  }

  return { favoritesBusy, favoritesMessage, handleRefreshFavorites }
}
