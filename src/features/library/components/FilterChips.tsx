import type React from 'react'
import type { Filter } from '@/features/series/types'
import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'planned', label: 'Pendientes' },
  { value: 'watching', label: 'En curso' },
  { value: 'completed', label: 'Completadas' },
  { value: 'favorites', label: UI_LABELS.favorites },
  { value: 'untagged', label: 'Sin etiquetar' }
]

const SUPER_FAVORITES_FILTER: { value: Filter; label: string } = {
  value: 'superfavorites',
  label: 'Superfavoritas'
}

interface FilterChipsProps {
  value: Filter
  onChange: (filter: Filter) => void
  includeSuperFavorites?: boolean
}

export const FilterChips: React.FC<FilterChipsProps> = ({
  value,
  onChange,
  includeSuperFavorites = false
}) => {
  const options = includeSuperFavorites ? [...FILTERS, SUPER_FAVORITES_FILTER] : FILTERS

  return (
    <div className="relative mt-3 min-w-0 flex-1">
      <select
        id="series-filter"
        name="series-filter"
        value={value}
        onChange={(event) => onChange(event.target.value as Filter)}
        aria-label="Filtrar series"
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
