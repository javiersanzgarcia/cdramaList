import { useSeriesEditorActions } from '@/features/series/hooks/useSeriesEditorActions'
import { useSeriesPartActions } from '@/features/series/hooks/useSeriesPartActions'
import { useSeriesRefreshActions } from '@/features/series/hooks/useSeriesRefreshActions'

import type { Dispatch, SetStateAction } from 'react'
import type { ChapterCandidate, SeriesRefreshResult } from '@/features/discovery/types'
import type {
  Part,
  PartMetaPatch,
  RefreshFavoritesResult,
  Series,
  SeriesDraft,
  SeriesOriginCountry,
  SeriesStatus
} from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { DriveSync } from '@/features/sync/types'
import type { PlayerState } from '@/types/app'

interface UseSeriesActionsOptions {
  series: Series[]
  setSeries: Dispatch<SetStateAction<Series[]>>
  tags: Tag[]
  drive: Pick<DriveSync, 'connected' | 'syncNow'>
  setSelectedSeriesId: Dispatch<SetStateAction<string | null>>
  setPlayer: Dispatch<SetStateAction<PlayerState | null>>
  setAddTargetId: Dispatch<SetStateAction<string | null>>
  setAddOpen: Dispatch<SetStateAction<boolean>>
}

interface UseSeriesActionsResult {
  updateSeries: (updater: (current: Series[]) => Series[]) => void
  openSeries: (item: Series) => void
  playSeries: (item: Series, index: number) => void
  savePosition: (seriesId: string, videoId: string, seconds: number) => void
  toggleFavorite: (id: string) => void
  toggleSuperFavorite: (id: string) => void
  setSeriesThumbnail: (id: string, thumbnail: string) => void
  setSeriesStatus: (id: string, status: SeriesStatus) => void
  updateAliases: (id: string, aliases: string[]) => void
  updateOriginCountry: (id: string, originCountry: SeriesOriginCountry) => void
  updateTitle: (id: string, title: string) => void
  updateSeriesNote: (id: string, note: string) => void
  updateSeriesRating: (id: string, rating: number | undefined) => void
  updatePartMeta: (seriesId: string, videoId: string, patch: PartMetaPatch) => void
  setWatched: (seriesId: string, videoId: string, watched: boolean) => void
  movePart: (seriesId: string, fromIndex: number, toIndex: number) => void
  reorderPartsBulk: (seriesId: string, orderedIds: string[]) => void
  removePart: (seriesId: string, videoId: string) => void
  removeUnavailableParts: (seriesId: string) => void
  handleSave: (draft: SeriesDraft, title: string, parts: Part[]) => void
  deleteSeries: (id: string) => void
  handleAddParts: (item: Series) => void
  fillMissingDurations: (item: Series) => Promise<void>
  handleAddCandidate: (
    item: Series,
    candidate: ChapterCandidate,
    options: { partNumber?: number; isFinal?: boolean }
  ) => Promise<{ synced: boolean }>
  checkPartsAvailability: (
    item: Series
  ) => Promise<{ checked: number; removed: number; deleted: boolean }>
  handleRefreshSeries: (
    item: Series,
    options?: { deep?: boolean }
  ) => Promise<SeriesRefreshResult>
  handleRefreshFavorites: () => Promise<RefreshFavoritesResult>
  discardCandidate: (item: Series, videoId: string) => void
}

export function useSeriesActions(options: UseSeriesActionsOptions): UseSeriesActionsResult {
  const editorActions = useSeriesEditorActions(options)
  const partActions = useSeriesPartActions(options)
  const refreshActions = useSeriesRefreshActions(options)

  return {
    ...editorActions,
    ...partActions,
    ...refreshActions
  }
}
