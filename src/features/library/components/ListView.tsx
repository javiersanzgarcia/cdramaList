import type React from 'react'
import { useState, type ReactNode } from 'react'
import {
  filterSeries,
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
import { UI_LABELS } from '@/utils/constants'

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
  onToggleFavorite,
  onAdd,
  newChapterSeriesIds
}) => {
  const [onlyNewChapters, setOnlyNewChapters] = useState(false)
  const newChapterSet = new Set(newChapterSeriesIds)

  const plannedCount = series.filter((item) => seriesStatus(item) === 'planned').length
  const watchingCount = series.filter((item) => seriesStatus(item) === 'watching').length
  const completedCount = series.filter((item) => seriesStatus(item) === 'completed').length
  const newChaptersCount = series.filter(
    (item) => item.favorite && newChapterSet.has(item.id)
  ).length

  const tagged =
    tagFilter === 'all'
      ? series
      : series.filter((item) => (item.tagIds ?? []).includes(tagFilter))
  const byNews = onlyNewChapters
    ? tagged.filter((item) => item.favorite && newChapterSet.has(item.id))
    : tagged
  const visible = sortSeries(filterSeries(byNews, query, listFilter), sort)
  const activeTag = tags.find((tag) => tag.id === tagFilter && !tag.deletedAt)

  const suggestions = suggestPendingSeries(series)
  const taggedIds = new Set(tagged.map((item) => item.id))
  const visibleSuggestions =
    (listFilter === 'all' || listFilter === 'planned') && !query.trim() && !onlyNewChapters
      ? suggestions.filter((item) => taggedIds.has(item.series.id)).slice(0, 4)
      : []
  const suggestionIdSet = new Set(visibleSuggestions.map((item) => item.series.id))
  const tagNameById = new Map(tags.map((tag) => [tag.id, tag.name]))
  const gridItems =
    visibleSuggestions.length > 0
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
            description="Añade las series que estás viendo, las que quieres empezar o las que ya terminaste. Todo se guarda en tu dispositivo."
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

          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { key: 'planned' as const, label: 'Pendientes', value: plannedCount },
              { key: 'watching' as const, label: 'En curso', value: watchingCount },
              { key: 'completed' as const, label: 'Completadas', value: completedCount }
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
              Con capítulos nuevos
              <span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs text-ink">
                {newChaptersCount}
              </span>
            </button>
          )}

          <SearchBar value={query} onChange={onQueryChange} />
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
              title="Ninguna serie coincide"
              description={
                query.trim()
                  ? `No hay series que coincidan con «${query.trim()}» con los filtros seleccionados.`
                  : onlyNewChapters
                    ? 'No hay favoritas con capítulos nuevos que cumplan los filtros seleccionados.'
                    : activeTag
                      ? `No hay series con la etiqueta «${activeTag.name}» que cumplan el filtro seleccionado.`
                      : 'No hay series que cumplan el filtro seleccionado.'
              }
              actionLabel="Ver todas"
              onAction={() => {
                setOnlyNewChapters(false)
                onQueryChange('')
                onTagFilterChange('all')
                onListFilterChange('all')
              }}
            />
          ) : (
            <div className="mt-4 space-y-4">
              {visibleSuggestions.length > 0 && (
                <section className="rounded-3xl border border-line bg-surface/60 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink-strong">
                        Sugeridas para ti
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-subtle">
                        Pendientes con etiquetas parecidas a las series que ya completaste.
                      </p>
                    </div>
                    <span className="rounded-full bg-surface-raised px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                      {visibleSuggestions.length}
                    </span>
                  </div>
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
                </section>
              )}

              <div className="grid grid-cols-2 gap-3">
                {gridItems.map((item) => (
                  <SeriesCard
                    key={item.id}
                    series={item}
                    tags={tags}
                    onOpen={onOpen}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}
