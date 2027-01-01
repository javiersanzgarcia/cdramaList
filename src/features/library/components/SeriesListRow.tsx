import {
  progressLabel,
  progressPercent,
  seriesStatus
} from '@/features/series/services/series'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'

interface SeriesListRowProps {
  series: Series
  table?: boolean
  onOpen: (series: Series) => void
  onToggleFavorite: (id: string) => void
}

export const SeriesListRow: React.FC<SeriesListRowProps> = ({
  series,
  table = false,
  onOpen,
  onToggleFavorite
}) => {
  const progress = progressPercent(series)

  return (
    <article
      className={
        table
          ? 'grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-xl border border-line bg-surface/50 px-2 py-2'
          : 'flex items-center gap-3 rounded-2xl border border-line bg-surface/60 p-3'
      }
    >
      <button
        type="button"
        onClick={() => onOpen(series)}
        className={
          table ? 'min-w-0 text-left' : 'flex min-w-0 flex-1 items-center gap-3 text-left'
        }
      >
        {!table && (
          <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-surface-raised">
            {series.thumbnail && (
              <img
                referrerPolicy="no-referrer"
                src={series.thumbnail}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            )}
          </div>
        )}
        <div className={table ? 'min-w-0' : 'min-w-0 flex-1'}>
          <p className={`truncate font-semibold text-ink ${table ? 'text-xs' : 'text-sm'}`}>
            {series.title}
          </p>
          <p className="truncate text-[10px] text-ink-subtle">{series.channelTitle}</p>
          {!table && (
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-raised">
                <div className="h-full bg-brand" style={{ width: `${progress}%` }} />
              </div>
              <span className="shrink-0 text-[10px] text-ink-faint">
                {progressLabel(series)}
              </span>
            </div>
          )}
        </div>
      </button>
      {table && (
        <span className="text-[9px] font-semibold uppercase text-ink-faint">
          {seriesStatus(series) === 'completed'
            ? t('library.series_row.status_completed')
            : seriesStatus(series) === 'watching'
              ? t('library.series_row.status_watching')
              : t('library.series_row.status_planned')}
        </span>
      )}
      {table && (
        <span className="min-w-9 text-right text-[10px] font-semibold text-ink-muted">
          {progressLabel(series)}
        </span>
      )}
      <button
        type="button"
        onClick={() => onToggleFavorite(series.id)}
        aria-label={
          series.favorite
            ? `Quitar ${series.title} de favoritas`
            : `Añadir ${series.title} a favoritas`
        }
        aria-pressed={series.favorite}
        className={`grid size-8 shrink-0 place-items-center rounded-full ${
          series.favorite ? 'bg-brand/15 text-brand-soft' : 'bg-surface-raised text-ink-muted'
        }`}
      >
        <Icon.Heart filled={series.favorite} className="size-4" />
      </button>
    </article>
  )
}
