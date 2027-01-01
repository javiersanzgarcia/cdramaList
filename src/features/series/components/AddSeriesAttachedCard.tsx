import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'

interface AddSeriesAttachedCardProps {
  series: Series
}

export const AddSeriesAttachedCard: React.FC<AddSeriesAttachedCardProps> = ({ series }) => {
  return (
    <div className="mb-4 flex items-center gap-3 rounded-2xl border border-success-strong/25 bg-success-strong/10 p-3">
      <span className="relative aspect-video w-16 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
        {series.thumbnail && (
          <img
            referrerPolicy="no-referrer"
            src={series.thumbnail}
            alt=""
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = 'none'
            }}
            className="size-full object-cover"
          />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wide text-success-soft">
          {t('series.add_attached.badge')}
        </p>
        <p className="break-words text-sm font-semibold text-ink">{series.title}</p>
        <p className="mt-0.5 text-[11px] text-success-softer/70">
          {series.parts.length} {series.parts.length === 1 ? 'parte' : 'partes'} en la serie
        </p>
      </div>
    </div>
  )
}
