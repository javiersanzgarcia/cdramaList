import type React from 'react'
import type { ReactNode } from 'react'
import { continueWatching } from '@/features/series/services/series'
import type { Filter, Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import { ContinueWatchingRow } from '@/features/library/components/ContinueWatchingRow'
import { EmptyState } from '@/features/library/components/EmptyState'
import { FavoritesRefreshPanel } from '@/features/library/components/FavoritesRefreshPanel'
import { HomeIntro } from '@/features/library/components/HomeIntro'
import { SeriesCard } from '@/features/library/components/SeriesCard'
import { UpcomingEpisodes } from '@/features/library/components/UpcomingEpisodes'
import { useFavoritesRefresh } from '@/features/library/hooks/useFavoritesRefresh'
import type { FavoritesRefreshResult } from '@/features/library/types'
import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'

interface HomeViewProps {
  header: ReactNode
  series: Series[]
  availableSeries: Series[]
  tags: Tag[]
  query: string
  filter: Filter
  onQueryChange: (value: string) => void
  onFilterChange: (filter: Filter) => void
  onOpen: (series: Series) => void
  onPlay: (series: Series, index: number) => void
  onToggleFavorite: (id: string) => void
  onAdd: () => void
  onRefreshFavorites: () => Promise<FavoritesRefreshResult>
  onOpenSettings: () => void
}

export const HomeView: React.FC<HomeViewProps> = ({
  header,
  series,
  availableSeries,
  tags,
  query,
  filter,
  onQueryChange,
  onFilterChange,
  onOpen,
  onPlay,
  onToggleFavorite,
  onAdd,
  onRefreshFavorites,
  onOpenSettings
}) => {
  const continueList = continueWatching(availableSeries).slice(0, 8)
  const showContinue = query.trim().length === 0 && filter === 'all' && continueList.length > 0
  const favoriteList = availableSeries.filter((item) => item.favorite)
  const lastFavoritesRefreshAt = favoriteList.reduce<number | undefined>((latest, item) => {
    if (item.lastFavoritesRefreshAt == null) return latest
    return latest == null || item.lastFavoritesRefreshAt > latest
      ? item.lastFavoritesRefreshAt
      : latest
  }, undefined)
  const { favoritesBusy, favoritesMessage, handleRefreshFavorites } = useFavoritesRefresh({
    onRefreshFavorites
  })

  const sectionTitle =
    filter === 'favorites' ? 'Tus favoritas' : filter === 'all' ? 'Tus series' : 'Resultados'

  function clearFilters() {
    onQueryChange('')
    onFilterChange('all')
  }

  return (
    <>
      {header}

      <HomeIntro
        query={query}
        filter={filter}
        onQueryChange={onQueryChange}
        onFilterChange={onFilterChange}
        onAdd={onAdd}
        onOpenSettings={onOpenSettings}
      />

      {showContinue && (
        <ContinueWatchingRow
          series={continueList}
          onPlay={onPlay}
          onToggleFavorite={onToggleFavorite}
        />
      )}

      <UpcomingEpisodes series={availableSeries} onOpen={onOpen} />

      <section className="px-4 pt-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-ink-strong">{sectionTitle}</h3>
          <span className="shrink-0 text-xs text-ink-subtle">
            {series.length} {series.length === 1 ? 'serie' : 'series'}
          </span>
        </div>

        {filter === 'favorites' && favoriteList.length > 0 && (
          <FavoritesRefreshPanel
            busy={favoritesBusy}
            message={favoritesMessage}
            hasSuperFavorites={availableSeries.some(
              (item) => item.favorite && item.superFavorite
            )}
            lastRefreshAt={lastFavoritesRefreshAt}
            onRefresh={() => void handleRefreshFavorites()}
          />
        )}

        {series.length > 0 ? (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {series.map((item) => (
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
        ) : availableSeries.length === 0 ? (
          <EmptyState
            icon={<Icon.Youtube className="size-6" />}
            title={UI_LABELS.emptyList}
            description="Añade una serie pegando un enlace de YouTube. La app buscará las partes y guardará tu progreso."
            actionLabel={UI_LABELS.addSeries}
            onAction={onAdd}
          />
        ) : (
          <EmptyState
            icon={<Icon.Search className="size-6" />}
            title="Sin resultados"
            description={
              query.trim().length > 0
                ? `No encontramos series para «${query}». Prueba con otro título o canal.`
                : 'Todavía no tienes series en este apartado. Marca una como en curso, pendiente o completada.'
            }
            actionLabel="Ver todas las series"
            onAction={clearFilters}
          />
        )}
      </section>
    </>
  )
}
