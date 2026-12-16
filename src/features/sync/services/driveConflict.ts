import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { DriveConflictSummary } from '@/features/sync/types'
import { syncSignature } from '@/features/sync/services/drive'

export function hasDriveConflict(
  localSeries: Series[],
  localTags: Tag[],
  remoteSeries: Series[],
  remoteTags: Tag[],
  baseSeries: Series[],
  baseTags: Tag[]
): boolean {
  const localSignature = syncSignature(localSeries, localTags)
  const remoteSignature = syncSignature(remoteSeries, remoteTags)
  const baseSignature = syncSignature(baseSeries, baseTags)

  return (
    localSignature !== baseSignature &&
    remoteSignature !== baseSignature &&
    localSignature !== remoteSignature
  )
}

export function summarizeDriveConflict(
  localSeries: Series[],
  localTags: Tag[],
  remoteSeries: Series[],
  remoteTags: Tag[],
  combinedSeries: Series[],
  combinedTags: Tag[]
): DriveConflictSummary {
  return {
    localSeries: localSeries.filter((item) => !item.deletedAt).length,
    remoteSeries: remoteSeries.filter((item) => !item.deletedAt).length,
    combinedSeries: combinedSeries.filter((item) => !item.deletedAt).length,
    localTags: localTags.filter((tag) => !tag.deletedAt).length,
    remoteTags: remoteTags.filter((tag) => !tag.deletedAt).length,
    combinedTags: combinedTags.filter((tag) => !tag.deletedAt).length
  }
}
