import { t } from '@/i18n'

import type React from 'react'

interface SeriesStatsProps {
  total: number
  expectedTotal: number
  watched: number
  durationLabel?: string
  durationCaption: string
}

export const SeriesStats: React.FC<SeriesStatsProps> = ({
  total,
  expectedTotal,
  watched,
  durationLabel,
  durationCaption
}) => {
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      <div className="rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
        <p className="text-lg font-bold text-ink">
          {total}
          {expectedTotal > 0 && (
            <span className="text-sm font-semibold text-ink-subtle">/{expectedTotal}</span>
          )}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-subtle">
          {expectedTotal > 0 ? t('series.stats.parts_with_total') : t('series.parts.title')}
        </p>
      </div>
      <div className="rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
        <p className="text-lg font-bold text-ink">{watched}</p>
        <p className="mt-0.5 text-[11px] text-ink-subtle">{t('series.stats.watched')}</p>
      </div>
      <div className="rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
        <p className="text-lg font-bold text-ink">
          {durationLabel ?? t('series.stats.duration_unknown')}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-subtle">{durationCaption}</p>
      </div>
    </div>
  )
}
