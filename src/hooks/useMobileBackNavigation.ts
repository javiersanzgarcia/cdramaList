import { useEffect, useRef } from 'react'

import { APP_NAME, BUSY_HISTORY_KEY } from '@/utils/constants'

type OverlayId = 'player' | 'add' | 'account' | 'tagManager' | 'series'

interface UseMobileBackNavigationOptions {
  selectedSeriesId: string | null
  playerOpen: boolean
  addOpen: boolean
  accountOpen: boolean
  tagManagerOpen: boolean
  refreshing: boolean
  closePlayer: () => void
  closeAdd: () => void
  closeSeries: () => void
  closeAccount: () => void
  closeTagManager: () => void
}

const OVERLAY_KEY = `${APP_NAME}Overlay`

const OVERLAY_IDS: OverlayId[] = [
  'player',
  'add',
  'account',
  'tagManager',
  'series'
]

export function useMobileBackNavigation(options: UseMobileBackNavigationOptions): void {
  const stateRef = useRef(options)
  const stackRef = useRef<OverlayId[]>([])

  useEffect(() => {
    stateRef.current = options
  })

  const open: OverlayId[] = []
  if (options.playerOpen) open.push('player')
  if (options.addOpen) open.push('add')
  if (options.accountOpen) open.push('account')
  if (options.tagManagerOpen) open.push('tagManager')
  if (options.selectedSeriesId) open.push('series')

  const openKey = open.join(',')

  useEffect(() => {
    function closeOverlay(id: OverlayId) {
      const s = stateRef.current
      if (id === 'player') s.closePlayer()
      if (id === 'add') s.closeAdd()
      if (id === 'account') s.closeAccount()
      if (id === 'tagManager') s.closeTagManager()
      if (id === 'series') s.closeSeries()
    }

    function handlePopState() {
      const current = window.history.state as Record<string, unknown> | null
      if (current?.[BUSY_HISTORY_KEY]) return

      const depth =
        typeof current?.[OVERLAY_KEY] === 'number' ? current[OVERLAY_KEY] : 0
      const stack = stackRef.current
      while (stack.length > depth) {
        const id = stack.pop()
        if (id) closeOverlay(id)
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (options.refreshing) return

    const stack = stackRef.current
    const list = openKey ? (openKey.split(',') as OverlayId[]) : []

    while (stack.length > 0 && !list.includes(stack[stack.length - 1])) {
      stack.pop()
      const current = window.history.state as Record<string, unknown> | null
      if (current?.[OVERLAY_KEY] === stack.length + 1) {
        window.history.back()
      }
    }

    for (const id of OVERLAY_IDS) {
      if (list.includes(id)) continue
      const index = stack.lastIndexOf(id)
      if (index !== -1) stack.splice(index, 1)
    }

    for (const id of list) {
      if (stack.includes(id)) continue
      stack.push(id)
      window.history.pushState(
        { ...(window.history.state ?? {}), [OVERLAY_KEY]: stack.length },
        ''
      )
    }
  }, [openKey, options.refreshing])
}
