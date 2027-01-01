import { useEffect } from 'react'

import { BUSY_HISTORY_KEY } from '@/utils/constants'

export function useBusyGuard(refreshing: boolean): void {
  useEffect(() => {
    if (!refreshing) return

    const guardState = {
      ...(window.history.state ?? {}),
      [BUSY_HISTORY_KEY]: true
    }
    window.history.pushState(guardState, '')

    function handlePopState() {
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
      if (window.history.state?.[BUSY_HISTORY_KEY]) {
        window.history.back()
      }
    }
  }, [refreshing])
}
