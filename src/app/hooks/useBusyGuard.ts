import { useEffect } from 'react'
import { BUSY_HISTORY_KEY } from '@/shared/lib/constants'

/**
 * Mientras se actualiza una serie, avisa antes de cerrar o recargar la app y
 * absorbe el botón «atrás» del navegador para no interrumpir la búsqueda ni
 * dejar la sincronización a medias.
 */
export function useBusyGuard(refreshing: boolean) {
  useEffect(() => {
    if (!refreshing) return

    const guardState = {
      ...(window.history.state ?? {}),
      [BUSY_HISTORY_KEY]: true
    }
    window.history.pushState(guardState, '')

    function handlePopState() {
      // Al pulsar «atrás» la entrada de guardia sigue en el historial de avance,
      // así que se recupera con `forward()` en vez de crear una nueva: si se
      // hiciera `pushState` en cada pulsación quedarían entradas fantasma.
      if (window.history.state?.[BUSY_HISTORY_KEY]) return
      window.history.forward()
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('popstate', handlePopState)
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('popstate', handlePopState)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      // Retira la entrada de guardia sin salir de la app.
      if (window.history.state?.[BUSY_HISTORY_KEY]) {
        window.history.back()
      }
    }
  }, [refreshing])
}
