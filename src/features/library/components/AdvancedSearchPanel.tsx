import type React from 'react'
import type { SeriesOriginCountry } from '@/features/series/types'
import type { AdvancedSearchFilters } from '@/features/library/types'
import * as Icon from '@/components/Icons'

interface AdvancedSearchPanelProps {
  filters: AdvancedSearchFilters
  open: boolean
  activeCount: number
  onToggle: () => void
  onChange: (filters: AdvancedSearchFilters) => void
  onClear: () => void
}

const COUNTRIES: Array<{ value: SeriesOriginCountry; label: string }> = [
  { value: 'CN', label: 'China' },
  { value: 'KR', label: 'Corea del Sur' },
  { value: 'JP', label: 'Japón' },
  { value: 'TH', label: 'Tailandia' },
  { value: 'TR', label: 'Turquía' },
  { value: 'PH', label: 'Filipinas' },
  { value: 'TW', label: 'Taiwán' },
  { value: 'other', label: 'Otro' },
  { value: 'unknown', label: 'Desconocido' }
]

export const AdvancedSearchPanel: React.FC<AdvancedSearchPanelProps> = ({
  filters,
  open,
  activeCount,
  onToggle,
  onChange,
  onClear
}) => {
  function update<K extends keyof AdvancedSearchFilters>(
    key: K,
    value: AdvancedSearchFilters[K]
  ) {
    onChange({ ...filters, [key]: value })
  }

  return (
    <div className="mt-3 rounded-2xl border border-line bg-surface/60">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-semibold text-ink-soft"
      >
        <Icon.Search className="size-4" />
        <span className="flex-1">Búsqueda avanzada</span>
        {activeCount > 0 && (
          <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] text-brand-soft">
            {activeCount}
          </span>
        )}
        <Icon.ChevronDown
          className={`size-4 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="space-y-3 border-t border-line p-3">
          <label className="block text-[11px] font-medium text-ink-muted">
            Canal
            <input
              type="search"
              value={filters.channel}
              onChange={(event) => update('channel', event.target.value)}
              placeholder="Nombre del canal"
              className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-medium text-ink-muted">
              País
              <select
                value={filters.country}
                onChange={(event) =>
                  update(
                    'country',
                    event.target.value as AdvancedSearchFilters['country']
                  )
                }
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              >
                <option value="all">Todos</option>
                {COUNTRIES.map((country) => (
                  <option key={country.value} value={country.value}>
                    {country.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-medium text-ink-muted">
              Valoración
              <select
                value={filters.rating}
                onChange={(event) => update('rating', event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              >
                <option value="">Cualquiera</option>
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} {rating === 1 ? 'estrella' : 'estrellas'}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-medium text-ink-muted">
              Desde año
              <input
                type="number"
                inputMode="numeric"
                min="1900"
                max="2100"
                value={filters.yearFrom}
                onChange={(event) => update('yearFrom', event.target.value)}
                placeholder="2018"
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              />
            </label>
            <label className="text-[11px] font-medium text-ink-muted">
              Hasta año
              <input
                type="number"
                inputMode="numeric"
                min="1900"
                max="2100"
                value={filters.yearTo}
                onChange={(event) => update('yearTo', event.target.value)}
                placeholder="2026"
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-medium text-ink-muted">
              Duración mínima
              <select
                value={filters.minDuration}
                onChange={(event) => update('minDuration', event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              >
                <option value="">Sin mínimo</option>
                <option value="900">15 min</option>
                <option value="1800">30 min</option>
                <option value="3600">1 hora</option>
                <option value="7200">2 horas</option>
              </select>
            </label>
            <label className="text-[11px] font-medium text-ink-muted">
              Duración máxima
              <select
                value={filters.maxDuration}
                onChange={(event) => update('maxDuration', event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              >
                <option value="">Sin máximo</option>
                <option value="1800">30 min</option>
                <option value="3600">1 hora</option>
                <option value="7200">2 horas</option>
                <option value="14400">4 horas</option>
              </select>
            </label>
          </div>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="w-full rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-muted"
            >
              Limpiar filtros avanzados
            </button>
          )}
        </div>
      )}
    </div>
  )
}
