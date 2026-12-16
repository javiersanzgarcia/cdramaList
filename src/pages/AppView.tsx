import type React from 'react'
import { AppOverlays } from '@/pages/AppOverlays'
import type { AppController } from '@/types/app'
import { HomeView } from '@/features/library/components/HomeView'
import { ListView } from '@/features/library/components/ListView'
import { SettingsView } from '@/features/settings/components/SettingsView'
import { BottomNav } from '@/components/BottomNav'
import { TopBar } from '@/components/TopBar'

interface AppViewProps {
  controller: AppController
}

export const AppView: React.FC<AppViewProps> = ({ controller }) => {
  const {
    navigation,
    install,
    overlays,
    libraryData,
    account,
    seriesActions,
    tagActions,
    navigationActions,
    review,
    reviewActions,
    persistence,
    showFloatingActions
  } = controller
  const { tab, setTab } = navigation
  const { canInstall, promptInstall } = install
  const { googleUser, drive } = account
  const {
    series,
    tags,
    storedTags,
    filtered,
    tagCounts,
    watchedParts,
    favoriteCount,
    similarSeries
  } =
    libraryData
  const {
    accountOpen,
    setAccountOpen,
    selectedSeries,
    player,
    playerSeries,
    addOpen,
    addTarget,
    closeAdd,
    closeSeries,
    openSettingsFromAdd,
    setPlayer,
    tagManagerOpen,
    setTagManagerOpen,
    refreshing,
    setRefreshing,
    busyOperation,
    setBusyOperation
  } = overlays

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-canvas pb-24">
      <main className="flex-1">
        {tab === 'home' && (
          <HomeView
            header={
              <TopBar
                eyebrow="Tus historias, parte a parte"
                title="CdramaList"
                canInstall={canInstall}
                onInstall={promptInstall}
                user={googleUser}
                syncDirty={drive.dirty}
                syncStatus={drive.status}
                onOpenAccount={() => setAccountOpen(true)}
              />
            }
            series={filtered}
            availableSeries={series}
            tags={tags}
            query={navigation.query}
            filter={navigation.filter}
            onQueryChange={navigation.setQuery}
            onFilterChange={navigation.setFilter}
            onOpen={seriesActions.openSeriesFromLibrary}
            onPlay={seriesActions.playSeries}
            onToggleFavorite={seriesActions.toggleFavorite}
            onAdd={navigationActions.openAdd}
            onRefreshFavorites={seriesActions.refreshFavorites}
            onOpenSettings={() => setTab('settings')}
          />
        )}

        {tab === 'list' && (
          <ListView
            header={
              <TopBar
                eyebrow={`${series.length} ${series.length === 1 ? 'serie guardada' : 'series guardadas'}`}
                title="Mi lista"
                canInstall={canInstall}
                onInstall={promptInstall}
                user={googleUser}
                syncDirty={drive.dirty}
                syncStatus={drive.status}
                onOpenAccount={() => setAccountOpen(true)}
              />
            }
            series={series}
            tags={tags}
            tagFilter={navigation.tagFilter}
            listFilter={navigation.listFilter}
            query={navigation.listQuery}
            onQueryChange={navigation.setListQuery}
            sort={navigation.listSort}
            onSortChange={navigation.setListSort}
            onTagFilterChange={navigation.setTagFilter}
            onListFilterChange={navigation.setListFilter}
            onManageTags={() => setTagManagerOpen(true)}
            onOpen={seriesActions.openSeriesFromLibrary}
            onPlay={seriesActions.playSeries}
            onToggleFavorite={seriesActions.toggleFavorite}
            onAdd={navigationActions.openAdd}
            newChapterSeriesIds={review.queue}
          />
        )}

        {tab === 'settings' && (
          <SettingsView
            seriesCount={series.length}
            watchedPartsCount={watchedParts}
            favoriteCount={favoriteCount}
            canInstall={canInstall}
            googleUser={googleUser}
            syncEnabled={drive.connected}
            syncDirty={drive.dirty}
            syncStatus={drive.status}
            onInstall={promptInstall}
            onReset={persistence.handleReset}
            onExport={persistence.handleExport}
            onExportEncrypted={persistence.handleExportEncrypted}
            onImport={persistence.handleImport}
            onImportEncrypted={persistence.handleImportEncrypted}
            onUndoLastChange={persistence.handleUndoLastChange}
            onImportLinks={persistence.importLinks}
            onOpenLibrary={() => setTab('list')}
            onExportData={persistence.handleExport}
            onOpenAccount={() => setAccountOpen(true)}
          />
        )}
      </main>

      <BottomNav tab={tab} savedCount={series.length} onChange={setTab} />

      <AppOverlays
        showFloatingActions={showFloatingActions}
        reviewCount={review.queue.length}
        showAdd={tab === 'list' && series.length > 0}
        onReview={() =>
          review.openReviewSeries(review.queue[0], review.candidates[review.queue[0]] ?? [])
        }
        onAddSeries={navigationActions.openAdd}
        seriesSheet={
          selectedSeries && !player
            ? {
                series: selectedSeries,
                tags,
                similarSeries,
                ui: {
                  refreshing,
                  onBusyChange: (busy) => {
                    setBusyOperation('series')
                    setRefreshing(busy)
                  },
                  onClose: closeSeries
                },
                actions: {
                  onPlay: seriesActions.playSeries,
                  onToggleFavorite: seriesActions.toggleFavorite,
                  onToggleSuperFavorite: seriesActions.toggleSuperFavorite,
                  onSetThumbnail: seriesActions.setSeriesThumbnail,
                  onSetStatus: seriesActions.setSeriesStatus,
                  onSetWatched: seriesActions.setWatched,
                  onMovePart: seriesActions.movePart,
                  onReorderPartsBulk: seriesActions.reorderPartsBulk,
                  onRemovePart: seriesActions.removePart,
                  onRemoveUnavailableParts: seriesActions.removeUnavailableParts,
                  onCheckAvailability: seriesActions.checkPartsAvailability,
                  onAddParts: seriesActions.handleAddParts,
                  onRefresh: seriesActions.handleRefreshSeries,
                  onAddCandidate: seriesActions.handleAddCandidate,
                  onDiscardCandidate: seriesActions.discardCandidate,
                  onUpdateAliases: seriesActions.updateAliases,
                  onUpdateOriginCountry: seriesActions.updateOriginCountry,
                  onUpdateTitle: seriesActions.updateTitle,
                  onUpdateNote: seriesActions.updateSeriesNote,
                  onUpdateRating: seriesActions.updateSeriesRating,
                  onToggleTag: tagActions.toggleSeriesTag,
                  onCreateTag: tagActions.createTag,
                  onFillDurations: seriesActions.fillMissingDurations,
                  onDelete: reviewActions.deleteSeriesFromReview,
                  onOpenSeries: seriesActions.openSeriesFromLibrary
                },
                review: {
                  reviewRemaining: review.remaining,
                  onReviewNext: review.reviewNext,
                  initialCandidates: review.candidates[selectedSeries.id] ?? [],
                  onNewsHandled: review.handleNewsHandled
                }
              }
            : null
        }
        playerSheet={
          player && playerSeries
            ? {
                series: playerSeries,
                startIndex: player?.index ?? 0,
                onClose: () => setPlayer(null),
                onSetWatched: seriesActions.setWatched,
                onSavePosition: seriesActions.savePosition,
                onUpdatePartMeta: seriesActions.updatePartMeta,
                onFillDurations: seriesActions.fillMissingDurations
              }
            : null
        }
        addSheet={
          addOpen
            ? {
                series,
                targetSeries: addTarget ?? undefined,
                onClose: closeAdd,
                onSave: seriesActions.handleSave,
                onOpenSettings: openSettingsFromAdd
              }
            : null
        }
        accountSheet={
          accountOpen
            ? {
                user: googleUser,
                drive,
                onClose: () => setAccountOpen(false)
              }
            : null
        }
        tagSheet={
          tagManagerOpen
            ? {
                tags: storedTags,
                counts: tagCounts,
                onClose: () => setTagManagerOpen(false),
                onCreate: tagActions.createTag,
                onRename: tagActions.renameTag,
                onDelete: tagActions.deleteTag
              }
            : null
        }
        busyOpen={refreshing}
        busyTitle={
          busyOperation === 'favorites' ? 'Actualizando favoritas…' : 'Actualizando serie…'
        }
        busyMessage={
          busyOperation === 'favorites'
            ? 'No cierres la app ni cambies de pantalla. Estamos buscando capítulos nuevos en todas tus favoritas; puede tardar varios minutos.'
            : 'No cierres la app ni cambies de pantalla. Estamos buscando capítulos y guardando los cambios; puede tardar hasta un minuto.'
        }
      />
    </div>
  )
}
