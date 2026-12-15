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
    data,
    account,
    actions,
    review,
    persistence,
    showFloatingActions
  } = controller
  const { tab, setTab } = navigation
  const { canInstall, promptInstall } = install
  const { googleUser, drive } = account
  const { series, tags, allTags, filtered, tagCounts, watchedParts, favoriteCount } = data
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
            allSeries={series}
            tags={tags}
            query={navigation.query}
            filter={navigation.filter}
            onQueryChange={navigation.setQuery}
            onFilterChange={navigation.setFilter}
            onOpen={actions.openSeriesFromUi}
            onPlay={actions.playSeries}
            onToggleFavorite={actions.toggleFavorite}
            onAdd={actions.openAdd}
            onRefreshFavorites={actions.refreshFavorites}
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
            onOpen={actions.openSeriesFromUi}
            onToggleFavorite={actions.toggleFavorite}
            onAdd={actions.openAdd}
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
        onAddSeries={actions.openAdd}
        seriesSheet={
          selectedSeries && !player
            ? {
                series: selectedSeries,
                refreshing,
                onBusyChange: (busy) => {
                  setBusyOperation('series')
                  setRefreshing(busy)
                },
                onClose: closeSeries,
                onPlay: actions.playSeries,
                onToggleFavorite: actions.toggleFavorite,
                onToggleSuperFavorite: actions.toggleSuperFavorite,
                onSetThumbnail: actions.setSeriesThumbnail,
                onSetStatus: actions.setSeriesStatus,
                onSetWatched: actions.setWatched,
                onMovePart: actions.movePart,
                onRemovePart: actions.removePart,
                onAddParts: actions.handleAddParts,
                onRefresh: actions.handleRefreshSeries,
                onAddCandidate: actions.handleAddCandidate,
                onDiscardCandidate: actions.discardCandidate,
                onUpdateAliases: actions.updateAliases,
                onUpdateOriginCountry: actions.updateOriginCountry,
                onUpdateTitle: actions.updateTitle,
                tags,
                onToggleTag: actions.toggleSeriesTag,
                onCreateTag: actions.createTag,
                onFillDurations: actions.fillMissingDurations,
                onDelete: actions.handleDeleteSeries,
                reviewRemaining: review.remaining,
                onReviewNext: review.reviewNext,
                initialCandidates: review.candidates[selectedSeries.id] ?? [],
                onNewsHandled: review.handleNewsHandled
              }
            : null
        }
        playerSheet={
          player && playerSeries
            ? {
                series: playerSeries,
                startIndex: player?.index ?? 0,
                onClose: () => setPlayer(null),
                onSetWatched: actions.setWatched,
                onSavePosition: actions.savePosition,
                onUpdatePartMeta: actions.updatePartMeta,
                onFillDurations: actions.fillMissingDurations
              }
            : null
        }
        addSheet={
          addOpen
            ? {
                series,
                targetSeries: addTarget ?? undefined,
                onClose: closeAdd,
                onSave: actions.handleSave,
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
                tags: allTags,
                counts: tagCounts,
                onClose: () => setTagManagerOpen(false),
                onCreate: actions.createTag,
                onRename: actions.renameTag,
                onDelete: actions.deleteTag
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
