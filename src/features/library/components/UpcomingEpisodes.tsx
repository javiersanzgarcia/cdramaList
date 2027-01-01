import { upcomingEpisodes } from '@/features/library/services/upcomingEpisodes'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'

interface UpcomingEpisodesProps {
  series: Series[]
  onOpen: (series: Series) => void
}

export const UpcomingEpisodes: React.FC<UpcomingEpisodesProps> = ({ series, onOpen }) => {
  const episodes = upcomingEpisodes(series)
  if (episodes.length === 0) return null

  return (
    <section className="px-4 pt-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-ink-strong">
            {t('library.upcoming.title')}
          </h2>
          <p className="text-[11px] text-ink-subtle">{t('library.upcoming.subtitle')}</p>
        </div>
        <Icon.Clock className="size-5 text-brand-soft" />
      </div>
      <div className="mt-3 space-y-2">
        {episodes.map(({ series: item, part, publishedAt }) => (
          <button
            key={`${item.id}-${part.videoId}`}
            type="button"
            onClick={() => onOpen(item)}
            className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface/60 p-3 text-left"
          >
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-center">
              <span className="text-sm font-bold text-brand-soft">
                {new Date(publishedAt).toLocaleDateString('es-ES', { day: '2-digit' })}
              </span>
              <span className="text-[9px] uppercase text-ink-faint">
                {new Date(publishedAt).toLocaleDateString('es-ES', { month: 'short' })}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">{item.title}</p>
              <p className="truncate text-[11px] text-ink-subtle">{part.title}</p>
            </div>
            <Icon.ChevronRight className="size-4 shrink-0 text-ink-faint" />
          </button>
        ))}
      </div>
    </section>
  )
}
