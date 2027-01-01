import { FilterChips } from '@/features/library/components/FilterChips'
import { SearchBar } from '@/features/library/components/SearchBar'
import * as Icon from '@/components/Icons'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import { t } from '@/i18n'

import type React from 'react'
import type { Filter } from '@/features/series/types'

interface HomeIntroProps {
  query: string
  filter: Filter
  onQueryChange: (value: string) => void
  onFilterChange: (filter: Filter) => void
  onAdd: () => void
  onOpenSettings: () => void
}

export const HomeIntro: React.FC<HomeIntroProps> = ({
  query,
  filter,
  onQueryChange,
  onFilterChange,
  onAdd,
  onOpenSettings
}) => {
  const { youtubeConfigured } = useYouTubeConfiguration()

  return (
    <section className="px-4 pt-5">
      <h2 className="text-2xl font-bold tracking-tight">{t('library.home_intro.title')}</h2>
      <p className="mt-1 text-sm text-ink-muted">{t('library.home_intro.subtitle')}</p>

      <button
        type="button"
        onClick={onAdd}
        className="group mt-4 flex w-full items-center gap-3 rounded-2xl border border-brand/25 bg-linear-to-r from-brand/15 via-brand/5 to-warning/10 p-3.5 text-left transition active:scale-[0.99]"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-linear-to-br from-brand to-warning text-ink-bright shadow-lg shadow-brand/25">
          <Icon.Plus className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink">
            {t('library.home_intro.create_title')}
          </span>
          <span className="block text-xs text-ink-muted">
            {t('library.home_intro.create_subtitle')}
          </span>
        </span>
        <Icon.ChevronRight className="size-5 shrink-0 text-ink-subtle transition group-hover:translate-x-0.5" />
      </button>

      {!youtubeConfigured && (
        <button
          type="button"
          onClick={onOpenSettings}
          className="mt-2 flex w-full items-center gap-2 rounded-2xl border border-warning/20 bg-warning/5 px-3 py-2.5 text-left text-xs text-warning-softer/85 transition hover:border-warning/40"
        >
          <Icon.Key className="size-4 shrink-0" />
          <span className="flex-1">{t('library.home_intro.api_key_hint')}</span>
          <Icon.ChevronRight className="size-4 shrink-0" />
        </button>
      )}

      <SearchBar value={query} onChange={onQueryChange} />
      <FilterChips
        value={filter}
        onChange={onFilterChange}
        includeSuperFavorites
        includeUntagged={false}
      />
    </section>
  )
}
