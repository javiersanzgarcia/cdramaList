import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { Filter, SeriesStatus } from '@/features/series/types'

interface LibraryStatusSummaryProps {
  plannedCount: number
  watchingCount: number
  completedCount: number
  newChaptersCount: number
  listFilter: Filter
  onlyNewChapters: boolean
  onSelectStatus: (status: SeriesStatus) => void
  onToggleNewChapters: () => void
}

export const LibraryStatusSummary: React.FC<LibraryStatusSummaryProps> = ({
  plannedCount,
  watchingCount,
  completedCount,
  newChaptersCount,
  listFilter,
  onlyNewChapters,
  onSelectStatus,
  onToggleNewChapters
}) => {
  const cards: { key: SeriesStatus; label: string; value: number }[] = [
    { key: 'planned', label: t('library.filter.planned'), value: plannedCount },
    { key: 'watching', label: t('library.filter.watching'), value: watchingCount },
    { key: 'completed', label: t('library.filter.completed'), value: completedCount }
  ]

  return (
    <>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {cards.map((item) => {
          const active = !onlyNewChapters && listFilter === item.key
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectStatus(item.key)}
              className={`rounded-2xl border px-3 py-2 text-left transition ${
                active
                  ? 'border-brand/50 bg-brand/10 text-ink'
                  : 'border-line bg-surface/70 text-ink-muted hover:border-line-strong'
              }`}
            >
              <p className="text-lg font-semibold leading-none text-ink">{item.value}</p>
              <p className="mt-1 text-[11px] font-medium">{item.label}</p>
            </button>
          )
        })}
      </div>

      {(newChaptersCount > 0 || onlyNewChapters) && (
        <button
          type="button"
          onClick={onToggleNewChapters}
          className={`mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition ${
            onlyNewChapters
              ? 'border-brand/50 bg-brand/10 text-ink'
              : 'border-line bg-surface/70 text-ink-muted hover:border-line-strong'
          }`}
        >
          <Icon.Sparkles className="size-4" />
          {t('library.list.new_chapters')}
          <span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs text-ink">
            {newChaptersCount}
          </span>
        </button>
      )}
    </>
  )
}
