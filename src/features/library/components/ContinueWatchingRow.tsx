import type React from 'react'
import { useEffect, useRef } from 'react'
import { ContinueCard } from '@/features/library/components/ContinueCard'
import type { Series } from '@/features/series/types'

interface ContinueWatchingRowProps {
  series: Series[]
  onPlay: (series: Series, index: number) => void
  onOpen: (series: Series) => void
}

export const ContinueWatchingRow: React.FC<ContinueWatchingRowProps> = ({
  series,
  onPlay,
  onOpen
}) => {
  const continueScrollRef = useRef<HTMLDivElement>(null)

  // La barra de scroll está oculta, así que en desktop la rueda del ratón no
  // desplaza la fila horizontal. La convertimos en scroll horizontal mientras
  // quede contenido por mostrar; en los extremos dejamos libre el scroll vertical.
  useEffect(() => {
    const element = continueScrollRef.current
    if (!element) return
    const scroller: HTMLDivElement = element

    function handleWheel(event: WheelEvent) {
      if (event.deltaY === 0 || event.deltaX !== 0) return
      if (scroller.scrollWidth <= scroller.clientWidth) return

      const atStart = scroller.scrollLeft <= 0
      const atEnd = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 1
      if ((event.deltaY < 0 && atStart) || (event.deltaY > 0 && atEnd)) return

      event.preventDefault()
      scroller.scrollLeft += event.deltaY
    }

    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleWheel)
  }, [])

  return (
    <section className="px-4 pt-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink-strong">Continuar viendo</h3>
        <span className="shrink-0 text-xs text-ink-subtle">
          {series.length} {series.length === 1 ? 'serie' : 'series'}
        </span>
      </div>

      <div
        ref={continueScrollRef}
        className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1"
      >
        {series.map((item) => (
          <ContinueCard key={item.id} series={item} onPlay={onPlay} onOpen={onOpen} />
        ))}
      </div>
    </section>
  )
}
