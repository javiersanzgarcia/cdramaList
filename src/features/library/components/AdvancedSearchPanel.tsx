import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { SeriesOriginCountry } from '@/features/series/types'
import type { AdvancedSearchFilters } from '@/features/library/types'

interface AdvancedSearchPanelProps {
  filters: AdvancedSearchFilters
  open: boolean
  activeCount: number
  onToggle: () => void
  onChange: (filters: AdvancedSearchFilters) => void
  onClear: () => void
}

const COUNTRIES: Array<{ value: SeriesOriginCountry; label: string }> = [
  { value: 'CN', label: t('library.advanced_search.country_cn') },
  { value: 'KR', label: t('library.advanced_search.country_kr') },
  { value: 'JP', label: t('library.advanced_search.country_jp') },
  { value: 'TH', label: t('library.advanced_search.country_th') },
  { value: 'TR', label: t('library.advanced_search.country_tr') },
  { value: 'PH', label: t('library.advanced_search.country_ph') },
  { value: 'TW', label: t('library.advanced_search.country_tw') },
  { value: 'other', label: t('library.advanced_search.country_other') },
  { value: 'unknown', label: t('library.advanced_search.country_unknown') }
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
        <span className="flex-1">{t('library.advanced_search.title')}</span>
        {activeCount > 0 && (
          <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] text-brand-soft">
            {activeCount}
          </span>
        )}
        <Icon.ChevronDown className={`size-4 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="space-y-3 border-t border-line p-3">
          <label className="block text-[11px] font-medium text-ink-muted">
            {t('library.advanced_search.channel_label')}
            <input
              type="search"
              value={filters.channel}
              onChange={(event) => update('channel', event.target.value)}
              placeholder={t('library.advanced_search.channel_placeholder')}
              className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-medium text-ink-muted">
              {t('library.advanced_search.country_label')}
              <select
                value={filters.country}
                onChange={(event) =>
                  update('country', event.target.value as AdvancedSearchFilters['country'])
                }
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              >
                <option value="all">{t('library.advanced_search.country_all_option')}</option>
                {COUNTRIES.map((country) => (
                  <option key={country.value} value={country.value}>
                    {country.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-medium text-ink-muted">
              {t('library.advanced_search.rating_label')}
              <select
                value={filters.rating}
                onChange={(event) => update('rating', event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              >
                <option value="">{t('library.advanced_search.rating_any_option')}</option>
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
              {t('library.advanced_search.year_from_label')}
              <input
                type="number"
                inputMode="numeric"
                min="1900"
                max="2100"
                value={filters.yearFrom}
                onChange={(event) => update('yearFrom', event.target.value)}
                placeholder={t('library.advanced_search.year_from_placeholder')}
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              />
            </label>
            <label className="text-[11px] font-medium text-ink-muted">
              {t('library.advanced_search.year_to_label')}
              <input
                type="number"
                inputMode="numeric"
                min="1900"
                max="2100"
                value={filters.yearTo}
                onChange={(event) => update('yearTo', event.target.value)}
                placeholder={t('library.advanced_search.year_to_placeholder')}
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-medium text-ink-muted">
              {t('library.advanced_search.min_duration_label')}
              <select
                value={filters.minDuration}
                onChange={(event) => update('minDuration', event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              >
                <option value="">{t('library.advanced_search.min_duration_none')}</option>
                <option value="900">{t('library.advanced_search.duration_15_min')}</option>
                <option value="1800">{t('library.advanced_search.duration_30_min')}</option>
                <option value="3600">{t('library.advanced_search.duration_1_hour')}</option>
                <option value="7200">{t('library.advanced_search.duration_2_hours')}</option>
              </select>
            </label>
            <label className="text-[11px] font-medium text-ink-muted">
              {t('library.advanced_search.max_duration_label')}
              <select
                value={filters.maxDuration}
                onChange={(event) => update('maxDuration', event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink outline-none focus:border-brand/60"
              >
                <option value="">{t('library.advanced_search.max_duration_none')}</option>
                <option value="1800">{t('library.advanced_search.duration_30_min')}</option>
                <option value="3600">{t('library.advanced_search.duration_1_hour')}</option>
                <option value="7200">{t('library.advanced_search.duration_2_hours')}</option>
                <option value="14400">{t('library.advanced_search.duration_4_hours')}</option>
              </select>
            </label>
          </div>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="w-full rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-muted"
            >
              {t('library.advanced_search.clear_button')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
