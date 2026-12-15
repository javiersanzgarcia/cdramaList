import type { Dispatch, SetStateAction } from 'react'
import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { DriveSync } from '@/features/sync/types'
import type { PlayerState } from '@/types/app'
import { useSeriesEditorActions } from '@/features/series/hooks/useSeriesEditorActions'
import { useSeriesPartActions } from '@/features/series/hooks/useSeriesPartActions'
import { useSeriesRefreshActions } from '@/features/series/hooks/useSeriesRefreshActions'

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

export function useSeriesActions(options: UseSeriesActionsOptions) {
  const editorActions = useSeriesEditorActions(options)
  const partActions = useSeriesPartActions(options)
  const refreshActions = useSeriesRefreshActions(options)

  return {
    ...editorActions,
    ...partActions,
    ...refreshActions
  }
}
