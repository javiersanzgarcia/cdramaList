import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'
import { t } from '@/i18n'

import type React from 'react'
import type { Filter } from '@/features/series/types'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: t('library.filter.all') },
  { value: 'planned', label: t('library.filter.planned') },
  { value: 'watching', label: t('library.filter.watching') },
  { value: 'completed', label: t('library.filter.completed') },
  { value: 'favorites', label: UI_LABELS.favorites }
]

const UNTAGGED_FILTER: { value: Filter; label: string } = {
  value: 'untagged',
  label: t('library.filter.untagged')
}

const SUPER_FAVORITES_FILTER: { value: Filter; label: string } = {
  value: 'superfavorites',
  label: t('library.filter.superfavorites')
}

interface FilterChipsProps {
  value: Filter
  onChange: (filter: Filter) => void
  includeSuperFavorites?: boolean
  includeUntagged?: boolean
}

export const FilterChips: React.FC<FilterChipsProps> = ({
  value,
  onChange,
  includeSuperFavorites = false,
  includeUntagged = true
}) => {
  const options = [
    ...FILTERS,
    ...(includeUntagged ? [UNTAGGED_FILTER] : []),
    ...(includeSuperFavorites ? [SUPER_FAVORITES_FILTER] : [])
  ]

  return (
    <div className="relative mt-3 min-w-0 flex-1">
      <select
        id="series-filter"
        name="series-filter"
        value={value}
        onChange={(event) => onChange(event.target.value as Filter)}
        aria-label={t('library.filter.select_aria')}
        className="w-full cursor-pointer appearance-none rounded-full border border-line bg-surface/70 py-2 pl-4 pr-11 text-sm font-semibold text-ink outline-none transition hover:border-line-strong focus:border-brand/60 focus:ring-2 focus:ring-brand/25"
      >
        {options.map((filter) => (
          <option key={filter.value} value={filter.value} className="bg-surface text-ink">
            {filter.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center text-ink-subtle">
        <Icon.ChevronDown className="size-4" />
      </span>
    </div>
  )
}
