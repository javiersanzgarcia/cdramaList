import { useEffect, useRef, type RefObject } from 'react'

export function useHorizontalWheelScroll<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const scroller: T = element

    function handleWheel(event: WheelEvent) {
      if (event.deltaY === 0 || event.deltaX !== 0) return
      if (scroller.scrollWidth <= scroller.clientWidth) return

      const atStart = scroller.scrollLeft <= 0
      const atEnd = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 1
      if ((event.deltaY < 0 && atStart) || (event.deltaY > 0 && atEnd)) return

      event.preventDefault()
      scroller.scrollLeft += event.deltaY
    }

    scroller.addEventListener('wheel', handleWheel, { passive: false })
    return () => scroller.removeEventListener('wheel', handleWheel)
  }, [])

  return ref
}
