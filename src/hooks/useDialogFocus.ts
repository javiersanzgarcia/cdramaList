import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

interface UseDialogFocusOptions {
  active?: boolean
  initialFocusRef?: RefObject<HTMLElement | null>
}

export function useDialogFocus<T extends HTMLElement>(
  options: UseDialogFocusOptions = {}
): RefObject<T | null> {
  const { active = true, initialFocusRef } = options
  const containerRef = useRef<T>(null)

  useEffect(() => {
    if (!active) return
    const container = containerRef.current
    if (!container) return

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    function getFocusable(): HTMLElement[] {
      const current = containerRef.current
      if (!current) return []
      return Array.from(current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    }

    let changedTabIndex = false
    const initial = initialFocusRef?.current ?? getFocusable()[0] ?? container
    if (initial === container && !container.hasAttribute('tabindex')) {
      container.setAttribute('tabindex', '-1')
      changedTabIndex = true
    }
    initial.focus()

    function handleKey(event: KeyboardEvent) {
      if (event.key !== 'Tab' || event.defaultPrevented) return

      const focusable = getFocusable()
      if (focusable.length === 0) {
        event.preventDefault()
        containerRef.current?.focus()
        return
      }

      const index = focusable.indexOf(document.activeElement as HTMLElement)
      if (index === -1) {
        event.preventDefault()
        ;(event.shiftKey ? focusable[focusable.length - 1] : focusable[0]).focus()
        return
      }

      if (event.shiftKey && index === 0) {
        event.preventDefault()
        focusable[focusable.length - 1].focus()
      } else if (!event.shiftKey && index === focusable.length - 1) {
        event.preventDefault()
        focusable[0].focus()
      }
    }

    document.addEventListener('keydown', handleKey)

    return () => {
      document.removeEventListener('keydown', handleKey)
      if (changedTabIndex) container.removeAttribute('tabindex')
      if (previousFocus && document.contains(previousFocus)) previousFocus.focus()
    }
  }, [active, initialFocusRef])

  return containerRef
}
