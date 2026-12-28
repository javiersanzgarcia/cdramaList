import type React from 'react'
import { useState, type ReactNode } from 'react'
import {
  filterSeriesAdvanced,
  seriesStatus,
  sortSeries,
  suggestPendingSeries
} from '@/features/series/services/series'
import type { Filter, Series, SeriesSort } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import { EmptyState } from '@/features/library/components/EmptyState'
import { FilterChips } from '@/features/library/components/FilterChips'
import { SearchBar } from '@/features/library/components/SearchBar'
import { SortSelect } from '@/features/library/components/SortSelect'
import { TagFilterBar } from '@/features/tags/components/TagFilterBar'
import * as Icon from '@/components/Icons'
import { SeriesCard } from '@/features/library/components/SeriesCard'
import { AdvancedSearchPanel } from '@/features/library/components/AdvancedSearchPanel'
import { LibraryViewSelector } from '@/features/library/components/LibraryViewSelector'
import { SeriesListRow } from '@/features/library/components/SeriesListRow'
import type { AdvancedSearchFilters } from '@/features/library/types'
import { useAppStore } from '@/store/appStore'
import { CollectionManagerSheet } from '@/features/library/components/CollectionManagerSheet'
import { UI_LABELS } from '@/utils/constants'
import { t } from '@/i18n'

interface ListViewProps {
  header: ReactNode
  series: Series[]
  tags: Tag[]
  tagFilter: string
  listFilter: Filter
  query: string
  onQueryChange: (value: string) => void
  sort: SeriesSort
  onSortChange: (value: SeriesSort) => void
  onTagFilterChange: (value: string) => void
  onListFilterChange: (filter: Filter) => void
  onManageTags: () => void
  onOpen: (series: Series) => void
  onPlay: (series: Series, index: number) => void
  onToggleFavorite: (id: string) => void
  onAdd: () => void
  newChapterSeriesIds: string[]
}

export const ListView: React.FC<ListViewProps> = ({
  header,
  series,
  tags,
  tagFilter,
  listFilter,
  query,
  onQueryChange,
  sort,
  onSortChange,
  onTagFilterChange,
  onListFilterChange,
  onManageTags,
  onOpen,
  onPlay,
  onToggleFavorite,
  onAdd,
  newChapterSeriesIds
}) => {
  const viewMode = useAppStore((state) => state.libraryViewMode)
  const setViewMode = useAppStore((state) => state.setLibraryViewMode)
  const [onlyNewChapters, setOnlyNewChapters] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [suggestionsOpen, setSuggestionsOpen] = useState(true)
  const [collectionManagerOpen, setCollectionManagerOpen] = useState(false)
  const [collectionFilter, setCollectionFilter] = useState('all')
  const collections = useAppStore((state) => state.collections)
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedSearchFilters>({
    channel: '',
    country: 'all',
    yearFrom: '',
    yearTo: '',
    minDuration: '',
    maxDuration: '',
    rating: ''
  })
  const newChapterSet = new Set(newChapterSeriesIds)

  const plannedCount = series.filter((item) => seriesStatus(item) === 'planned').length
  const watchingCount = series.filter((item) => seriesStatus(item) === 'watching').length
  const completedCount = series.filter((item) => seriesStatus(item) === 'completed').length
  const newChaptersCount = series.filter(
    (item) => item.favorite && newChapterSet.has(item.id)
  ).length

  const collectionIds =
    collectionFilter === 'all'
      ? null
      : collections.find((collection) => collection.id === collectionFilter)?.seriesIds
  const tagged = collectionIds
    ? series.filter((item) => collectionIds.includes(item.id))
    : collectionFilter === 'all'
      ? series
      : []
  const taggedByLabel =
    tagFilter === 'all'
      ? tagged
      : tagged.filter((item) => (item.tagIds ?? []).includes(tagFilter))
  const byNews = onlyNewChapters
    ? taggedByLabel.filter((item) => item.favorite && newChapterSet.has(item.id))
    : taggedByLabel
  const visible = sortSeries(
    filterSeriesAdvanced(byNews, query, listFilter, advancedFilters),
    sort
  )
  const advancedActiveCount = Object.values(advancedFilters).filter(
    (value) => value !== '' && value !== 'all'
  ).length
  const activeTag = tags.find((tag) => tag.id === tagFilter && !tag.deletedAt)

  const suggestions = suggestPendingSeries(series)
  const taggedIds = new Set(taggedByLabel.map((item) => item.id))
  const visibleSuggestions =
    (listFilter === 'all' || listFilter === 'planned') && !query.trim() && !onlyNewChapters
      ? suggestions.filter((item) => taggedIds.has(item.series.id)).slice(0, 4)
      : []
  const suggestionIdSet = new Set(visibleSuggestions.map((item) => item.series.id))
  const tagNameById = new Map(tags.map((tag) => [tag.id, tag.name]))
  const gridItems =
    visibleSuggestions.length > 0 && suggestionsOpen
      ? visible.filter((item) => !suggestionIdSet.has(item.id))
      : visible

  return (
    <>
      {header}

      {series.length === 0 ? (
        <div className="px-4 pt-5">
          <EmptyState
            icon={<Icon.Bookmark className="size-6" />}
            title={UI_LABELS.emptyList}
            description={t('library.list.empty_list_description')}
            actionLabel={UI_LABELS.addSeries}
            onAction={onAdd}
          />
        </div>
      ) : (
        <div className="px-4 pt-5">
          <TagFilterBar
            tags={tags}
            value={tagFilter}
            onChange={onTagFilterChange}
            onManage={onManageTags}
          />

          <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
            <button
              type="button"
              onClick={() => setCollectionFilter('all')}
              aria-pressed={collectionFilter === 'all'}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                collectionFilter === 'all'
                  ? 'border-brand bg-brand/15 text-brand-soft'
                  : 'border-line text-ink-muted'
              }`}
            >
              {t('library.list.all_collections')}
            </button>
            {collections
              .filter((collection) => !collection.deletedAt)
              .map((collection) => (
                <button
                  key={collection.id}
                  type="button"
                  onClick={() => setCollectionFilter(collection.id)}
                  aria-pressed={collectionFilter === collection.id}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    collectionFilter === collection.id
                      ? 'border-brand bg-brand/15 text-brand-soft'
                      : 'border-line text-ink-muted'
                  }`}
                >
                  {collection.name}
                </button>
              ))}
            <button
              type="button"
              onClick={() => setCollectionManagerOpen(true)}
              className="shrink-0 rounded-full border border-dashed border-line px-3 py-1.5 text-xs font-semibold text-ink-subtle"
            >
              {t('library.list.manage_collections')}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              {
                key: 'planned' as const,
                label: t('library.filter.planned'),
                value: plannedCount
              },
              {
                key: 'watching' as const,
                label: t('library.filter.watching'),
                value: watchingCount
              },
              {
                key: 'completed' as const,
                label: t('library.filter.completed'),
                value: completedCount
              }
            ].map((item) => {
              const active = !onlyNewChapters && listFilter === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setOnlyNewChapters(false)
                    onListFilterChange(active ? 'all' : item.key)
                  }}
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
              onClick={() => {
                setOnlyNewChapters((current) => !current)
                if (!onlyNewChapters) onListFilterChange('all')
              }}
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

          <SearchBar value={query} onChange={onQueryChange} />
          <AdvancedSearchPanel
            filters={advancedFilters}
            open={advancedOpen}
            activeCount={advancedActiveCount}
            onToggle={() => setAdvancedOpen((current) => !current)}
            onChange={setAdvancedFilters}
            onClear={() =>
              setAdvancedFilters({
                channel: '',
                country: 'all',
                yearFrom: '',
                yearTo: '',
                minDuration: '',
                maxDuration: '',
                rating: ''
              })
            }
          />
          <LibraryViewSelector value={viewMode} onChange={setViewMode} />
          <div className="flex gap-2">
            <FilterChips
              value={listFilter}
              onChange={onListFilterChange}
              includeSuperFavorites
            />
            <SortSelect value={sort} onChange={onSortChange} />
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon={<Icon.Tag className="size-6" />}
              title={t('library.list.no_match_title')}
              description={
                query.trim()
                  ? `No hay series que coincidan con «${query.trim()}» con los filtros seleccionados.`
                  : onlyNewChapters
                    ? t('library.list.no_match_new_chapters')
                    : activeTag
                      ? `No hay series con la etiqueta «${activeTag.name}» que cumplan el filtro seleccionado.`
                      : t('library.list.no_match_generic')
              }
              actionLabel={t('library.list.show_all')}
              onAction={() => {
                setOnlyNewChapters(false)
                onQueryChange('')
                onTagFilterChange('all')
                setCollectionFilter('all')
                onListFilterChange('all')
              }}
            />
          ) : (
            <div className="mt-4 space-y-4">
              {visibleSuggestions.length > 0 && (
                <section className="rounded-3xl border border-line bg-surface/60 p-3">
                  <button
                    type="button"
                    onClick={() => setSuggestionsOpen((open) => !open)}
                    aria-expanded={suggestionsOpen}
                    aria-label={
                      suggestionsOpen
                        ? t('library.list.suggestions_collapse_aria')
                        : t('library.list.suggestions_expand_aria')
                    }
                    className="flex w-full items-start justify-between gap-3 text-left"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink-strong">
                        {t('library.list.suggestions_title')}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-subtle">
                        {t('library.list.suggestions_description')}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface-raised px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                      {visibleSuggestions.length}
                      <Icon.ChevronDown
                        className={`size-3.5 transition ${suggestionsOpen ? 'rotate-180' : ''}`}
                      />
                    </span>
                  </button>
                  {suggestionsOpen && (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {visibleSuggestions.map((suggestion) => {
                        const reason = suggestion.reasonTagIds
                          .map((id) => tagNameById.get(id))
                          .filter(Boolean)
                          .slice(0, 2)
                          .join(', ')
                        return (
                          <div key={suggestion.series.id} className="min-w-0">
                            <SeriesCard
                              series={suggestion.series}
                              tags={tags}
                              onOpen={onOpen}
                              onContinue={(item) => {
                                const index = item.parts.findIndex(
                                  (part) => !item.watched.includes(part.videoId)
                                )
                                if (index >= 0) onPlay(item, index)
                              }}
                              onToggleFavorite={onToggleFavorite}
                            />
                            {reason && (
                              <p className="mt-1 truncate px-1 text-[10px] text-ink-faint">
                                Por {reason}
                              </p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </section>
              )}

              {viewMode === 'cards' ? (
                <div className="grid grid-cols-2 gap-3">
                  {gridItems.map((item) => (
                    <SeriesCard
                      key={item.id}
                      series={item}
                      tags={tags}
                      onOpen={onOpen}
                      onContinue={(item) => {
                        const index = item.parts.findIndex(
                          (part) => !item.watched.includes(part.videoId)
                        )
                        if (index >= 0) onPlay(item, index)
                      }}
                      onToggleFavorite={onToggleFavorite}
                    />
                  ))}
                </div>
              ) : (
                <div className={viewMode === 'table' ? 'space-y-1' : 'space-y-2'}>
                  {gridItems.map((item) => (
                    <SeriesListRow
                      key={item.id}
                      series={item}
                      table={viewMode === 'table'}
                      onOpen={onOpen}
                      onToggleFavorite={onToggleFavorite}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {collectionManagerOpen && (
        <CollectionManagerSheet
          series={series}
          onClose={() => setCollectionManagerOpen(false)}
        />
      )}
    </>
  )
}
