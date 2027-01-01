import { SeriesCard } from '@/features/library/components/SeriesCard'
import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'

interface SimilarSeriesSectionProps {
  series: Series[]
  tags: Tag[]
  onOpen: (series: Series) => void
  onPlay: (series: Series, index: number) => void
  onToggleFavorite: (id: string) => void
}

export const SimilarSeriesSection: React.FC<SimilarSeriesSectionProps> = ({
  series,
  tags,
  onOpen,
  onPlay,
  onToggleFavorite
}) => {
  if (series.length === 0) return null

  return (
    <section className="mt-4 rounded-3xl border border-line bg-surface/60 p-3">
      <p className="text-sm font-semibold text-ink-strong">{t('series.similar.title')}</p>
      <p className="mt-0.5 text-[11px] text-ink-subtle">{t('series.similar.description')}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {series.map((item) => (
          <SeriesCard
            key={item.id}
            series={item}
            tags={tags}
            onOpen={onOpen}
            onContinue={(item) => {
              const index = item.parts.findIndex(
                (part) => !item.watched.includes(part.videoId)
              )
              if (index >= 0) onPlay(item, index)
            }}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    </section>
  )
}
