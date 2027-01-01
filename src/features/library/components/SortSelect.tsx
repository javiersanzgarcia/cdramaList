import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'
import { t } from '@/i18n'

import type React from 'react'
import type { SeriesSort } from '@/features/series/types'

const options: { value: SeriesSort; label: string }[] = [
  { value: 'recent', label: t('library.sort.recent') },
  { value: 'created', label: t('library.sort.created') },
  { value: 'title', label: t('library.sort.title') },
  { value: 'progress', label: t('library.sort.progress') },
  { value: 'favorites', label: UI_LABELS.favorites }
]

interface SortSelectProps {
  value: SeriesSort
  onChange: (value: SeriesSort) => void
}

export const SortSelect: React.FC<SortSelectProps> = ({ value, onChange }) => {
  return (
    <div className="relative mt-3 min-w-0 flex-1">
      <select
        id="series-sort"
        name="series-sort"
        value={value}
        onChange={(event) => onChange(event.target.value as SeriesSort)}
        aria-label={t('library.sort.select_aria')}
        className="w-full cursor-pointer appearance-none truncate rounded-full border border-line bg-surface/70 py-2 pl-3 pr-8 text-sm font-semibold text-ink outline-none transition hover:border-line-strong focus:border-brand/60 focus:ring-2 focus:ring-brand/25"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-surface text-ink">
            {option.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-ink-subtle">
        <Icon.ChevronDown className="size-4" />
      </span>
    </div>
  )
}
