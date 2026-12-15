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
    tab,
    setTab,
    canInstall,
    promptInstall,
    googleUser,
    drive,
    accountOpen,
    setAccountOpen,
    filtered,
    series,
    tags,
    query,
    setQuery,
    filter,
    setFilter,
    apiKey,
    apiKeyLocked,
    semanticConfigured,
    clientId,
    openSeriesFromUi,
    playSeries,
    toggleFavorite,
    openAdd,
    refreshFavorites,
    listQuery,
    setListQuery,
    listSort,
    setListSort,
    activeTagFilter,
    listFilter,
    setListFilter,
    setTagFilter,
    setTagManagerOpen,
    watchedParts,
    favoriteCount,
    setApiKeyOverride,
    handleReset,
    handleExport,
    handleExportEncrypted,
    handleImport,
    handleImportEncrypted,
    showFloatingActions,
    reviewQueue,
    reviewCandidates,
    openReviewSeries,
    reviewNext,
    selectedSeries,
    player,
    playerSeries,
    refreshing,
    setBusyOperation,
    setRefreshing,
    closeSeries,
    toggleSuperFavorite,
    setSeriesThumbnail,
    setSeriesStatus,
    setWatched,
    movePart,
    removePart,
    handleAddParts,
    handleRefreshSeries,
    handleAddCandidate,
    discardCandidate,
    updateAliases,
    updateOriginCountry,
    updateTitle,
    toggleSeriesTag,
    createTag,
    fillMissingDurations,
    handleDeleteSeries,
    reviewRemaining,
    handleNewsHandled,
    addOpen,
    addTarget,
    closeAdd,
    handleSave,
    openSettingsFromAdd,
    setPlayer,
    savePosition,
    updatePartMeta,
    tagManagerOpen,
    allTags,
    tagCounts,
    renameTag,
    deleteTag,
    busyOperation
  } = controller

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
            query={query}
            filter={filter}
            apiKeyConfigured={apiKey.length > 0}
            onQueryChange={setQuery}
            onFilterChange={setFilter}
            onOpen={openSeriesFromUi}
            onPlay={playSeries}
            onToggleFavorite={toggleFavorite}
            onAdd={openAdd}
            onRefreshFavorites={refreshFavorites}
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
            tagFilter={activeTagFilter}
            listFilter={listFilter}
            query={listQuery}
            onQueryChange={setListQuery}
            sort={listSort}
            onSortChange={setListSort}
            onTagFilterChange={setTagFilter}
            onListFilterChange={setListFilter}
            onManageTags={() => setTagManagerOpen(true)}
            onOpen={openSeriesFromUi}
            onToggleFavorite={toggleFavorite}
            onAdd={openAdd}
            newChapterSeriesIds={reviewQueue}
          />
        )}

        {tab === 'settings' && (
          <SettingsView
            apiKey={apiKey}
            seriesCount={series.length}
            watchedPartsCount={watchedParts}
            favoriteCount={favoriteCount}
            canInstall={canInstall}
            googleUser={googleUser}
            syncEnabled={drive.connected}
            syncDirty={drive.dirty}
            syncStatus={drive.status}
            onApiKeyChange={setApiKeyOverride}
            apiKeyLocked={apiKeyLocked}
            onInstall={promptInstall}
            onReset={handleReset}
            onExport={handleExport}
            onExportEncrypted={handleExportEncrypted}
            onImport={handleImport}
            onImportEncrypted={handleImportEncrypted}
            onOpenAccount={() => setAccountOpen(true)}
          />
        )}
      </main>

      <BottomNav tab={tab} savedCount={series.length} onChange={setTab} />

      <AppOverlays
        showFloatingActions={showFloatingActions}
        reviewCount={reviewQueue.length}
        showAdd={tab === 'list' && series.length > 0}
        onReview={() =>
          openReviewSeries(reviewQueue[0], reviewCandidates[reviewQueue[0]] ?? [])
        }
        onAddSeries={openAdd}
        seriesSheet={
          selectedSeries && !player
            ? {
                series: selectedSeries,
                semanticConfigured,
                refreshing,
                onBusyChange: (busy) => {
                  setBusyOperation('series')
                  setRefreshing(busy)
                },
                onClose: closeSeries,
                onPlay: playSeries,
                onToggleFavorite: toggleFavorite,
                onToggleSuperFavorite: toggleSuperFavorite,
                onSetThumbnail: setSeriesThumbnail,
                onSetStatus: setSeriesStatus,
                onSetWatched: setWatched,
                onMovePart: movePart,
                onRemovePart: removePart,
                onAddParts: handleAddParts,
                onRefresh: handleRefreshSeries,
                onAddCandidate: handleAddCandidate,
                onDiscardCandidate: discardCandidate,
                onUpdateAliases: updateAliases,
                onUpdateOriginCountry: updateOriginCountry,
                onUpdateTitle: updateTitle,
                tags,
                onToggleTag: toggleSeriesTag,
                onCreateTag: createTag,
                onFillDurations: fillMissingDurations,
                onDelete: handleDeleteSeries,
                reviewRemaining,
                onReviewNext: reviewNext,
                initialCandidates: reviewCandidates[selectedSeries.id] ?? [],
                onNewsHandled: handleNewsHandled
              }
            : null
        }
        playerSheet={
          player && playerSeries
            ? {
                series: playerSeries,
                startIndex: player.index,
                apiKey,
                onClose: () => setPlayer(null),
                onSetWatched: setWatched,
                onSavePosition: savePosition,
                onUpdatePartMeta: updatePartMeta,
                onFillDurations: fillMissingDurations
              }
            : null
        }
        addSheet={
          addOpen
            ? {
                apiKey,
                series,
                targetSeries: addTarget ?? undefined,
                onClose: closeAdd,
                onSave: handleSave,
                onOpenSettings: openSettingsFromAdd
              }
            : null
        }
        accountSheet={
          accountOpen
            ? {
                user: googleUser,
                clientId,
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
                onCreate: createTag,
                onRename: renameTag,
                onDelete: deleteTag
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
