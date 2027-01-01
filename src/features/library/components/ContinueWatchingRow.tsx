import { ContinueCard } from '@/features/library/components/ContinueCard'
import { useHorizontalWheelScroll } from '@/hooks/useHorizontalWheelScroll'
import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'

interface ContinueWatchingRowProps {
  series: Series[]
  onPlay: (series: Series, index: number) => void
  onToggleFavorite: (id: string) => void
}

export const ContinueWatchingRow: React.FC<ContinueWatchingRowProps> = ({
  series,
  onPlay,
  onToggleFavorite
}) => {
  const continueScrollRef = useHorizontalWheelScroll<HTMLDivElement>()

  return (
    <section className="px-4 pt-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink-strong">
          {t('library.continue_watching.title')}
        </h3>
        <span className="shrink-0 text-xs text-ink-subtle">
          {series.length} {series.length === 1 ? 'serie' : 'series'}
        </span>
      </div>

      <div
        ref={continueScrollRef}
        className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1"
      >
        {series.map((item) => (
          <ContinueCard
            key={item.id}
            series={item}
            onPlay={onPlay}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    </section>
  )
}
