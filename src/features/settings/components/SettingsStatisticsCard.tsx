import { calculateLibraryStatistics } from '@/features/library/services/statistics'
import { useAppStore } from '@/store/appStore'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours} h ${minutes} min`
  return `${minutes} min`
}

export const SettingsStatisticsCard: React.FC = () => {
  const series = useAppStore((state) => state.series)
  const statistics = calculateLibraryStatistics(series)

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-2xl bg-brand/10 text-brand-soft">
          <Icon.Sparkles className="size-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ink-strong">
            {t('settings.statistics.title')}
          </h2>
          <p className="text-[11px] text-ink-subtle">{t('settings.statistics.description')}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-canvas/60 p-3">
          <p className="text-xl font-bold text-ink">{statistics.completedSeries}</p>
          <p className="text-[11px] text-ink-subtle">
            {t('settings.statistics.completed_series')}
          </p>
        </div>
        <div className="rounded-2xl bg-canvas/60 p-3">
          <p className="text-xl font-bold text-ink">
            {statistics.watchedParts}/{statistics.totalParts}
          </p>
          <p className="text-[11px] text-ink-subtle">
            {t('settings.data.stat_parts_watched')}
          </p>
        </div>
        <div className="rounded-2xl bg-canvas/60 p-3">
          <p className="text-xl font-bold text-ink">
            {formatDuration(statistics.watchedSeconds)}
          </p>
          <p className="text-[11px] text-ink-subtle">
            {t('settings.statistics.time_watched')}
          </p>
        </div>
        <div className="rounded-2xl bg-canvas/60 p-3">
          <p className="text-xl font-bold text-ink">{statistics.countries}</p>
          <p className="text-[11px] text-ink-subtle">{t('settings.statistics.countries')}</p>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between rounded-2xl bg-canvas/60 px-3 py-2 text-[11px] text-ink-muted">
        <span>{statistics.favoriteSeries} favoritas</span>
        <span>
          {statistics.averageRating
            ? `Valoración media ${statistics.averageRating.toFixed(1)}`
            : t('settings.statistics.no_ratings')}
        </span>
      </div>
    </section>
  )
}
