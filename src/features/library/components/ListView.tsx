import { useState, type ReactNode } from 'react'

import {
  filterSeriesAdvanced,
  seriesStatus,
  sortSeries,
  suggestPendingSeries
} from '@/features/series/services/series'
import { EmptyState } from '@/features/library/components/EmptyState'
import { FilterChips } from '@/features/library/components/FilterChips'
import { SearchBar } from '@/features/library/components/SearchBar'
import { SortSelect } from '@/features/library/components/SortSelect'
import { TagFilterBar } from '@/features/tags/components/TagFilterBar'
import * as Icon from '@/components/Icons'
import { AdvancedSearchPanel } from '@/features/library/components/AdvancedSearchPanel'
import { CollectionFilterBar } from '@/features/library/components/CollectionFilterBar'
import { LibrarySeriesGrid } from '@/features/library/components/LibrarySeriesGrid'
import { LibraryStatusSummary } from '@/features/library/components/LibraryStatusSummary'
import { LibraryViewSelector } from '@/features/library/components/LibraryViewSelector'
import { SuggestionsSection } from '@/features/library/components/SuggestionsSection'
import { useAppStore } from '@/store/appStore'
import { CollectionManagerSheet } from '@/features/library/components/CollectionManagerSheet'
import { UI_LABELS } from '@/utils/constants'
import { t } from '@/i18n'

import type React from 'react'
import type { Filter, Series, SeriesSort, SeriesStatus } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { AdvancedSearchFilters } from '@/features/library/types'

const EMPTY_ADVANCED_FILTERS: AdvancedSearchFilters = {
  channel: '',
  country: 'all',
  yearFrom: '',
  yearTo: '',
  minDuration: '',
  maxDuration: '',
  rating: ''
}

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
  const [advancedFilters, setAdvancedFilters] =
    useState<AdvancedSearchFilters>(EMPTY_ADVANCED_FILTERS)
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
  const gridItems =
    visibleSuggestions.length > 0 && suggestionsOpen
      ? visible.filter((item) => !suggestionIdSet.has(item.id))
      : visible

  function handleSelectStatus(status: SeriesStatus) {
    const active = !onlyNewChapters && listFilter === status
    setOnlyNewChapters(false)
    onListFilterChange(active ? 'all' : status)
  }

  function handleToggleNewChapters() {
    setOnlyNewChapters((current) => !current)
    if (!onlyNewChapters) onListFilterChange('all')
  }

  function handleContinue(item: Series) {
    const index = item.parts.findIndex((part) => !item.watched.includes(part.videoId))
    if (index >= 0) onPlay(item, index)
  }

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

          <CollectionFilterBar
            collections={collections}
            value={collectionFilter}
            onChange={setCollectionFilter}
            onManage={() => setCollectionManagerOpen(true)}
          />

          <LibraryStatusSummary
            plannedCount={plannedCount}
            watchingCount={watchingCount}
            completedCount={completedCount}
            newChaptersCount={newChaptersCount}
            listFilter={listFilter}
            onlyNewChapters={onlyNewChapters}
            onSelectStatus={handleSelectStatus}
            onToggleNewChapters={handleToggleNewChapters}
          />

          <SearchBar value={query} onChange={onQueryChange} />
          <AdvancedSearchPanel
            filters={advancedFilters}
            open={advancedOpen}
            activeCount={advancedActiveCount}
            onToggle={() => setAdvancedOpen((current) => !current)}
            onChange={setAdvancedFilters}
            onClear={() => setAdvancedFilters(EMPTY_ADVANCED_FILTERS)}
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
                <SuggestionsSection
                  suggestions={visibleSuggestions}
                  tags={tags}
                  open={suggestionsOpen}
                  onToggle={() => setSuggestionsOpen((open) => !open)}
                  onOpen={onOpen}
                  onContinue={handleContinue}
                  onToggleFavorite={onToggleFavorite}
                />
              )}

              <LibrarySeriesGrid
                viewMode={viewMode}
                items={gridItems}
                tags={tags}
                onOpen={onOpen}
                onContinue={handleContinue}
                onToggleFavorite={onToggleFavorite}
              />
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
