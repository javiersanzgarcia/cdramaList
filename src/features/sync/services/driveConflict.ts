import { syncSignature } from '@/features/sync/services/drive'

import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { SeriesCollection } from '@/features/library/types'
import type { DriveConflictSummary } from '@/features/sync/types'

export function hasDriveConflict(
  localSeries: Series[],
  localTags: Tag[],
  remoteSeries: Series[],
  remoteTags: Tag[],
  localCollections: SeriesCollection[],
  remoteCollections: SeriesCollection[],
  baseSeries: Series[],
  baseTags: Tag[],
  baseCollections: SeriesCollection[]
): boolean {
  const localSignature = syncSignature(localSeries, localTags, localCollections)
  const remoteSignature = syncSignature(remoteSeries, remoteTags, remoteCollections)
  const baseSignature = syncSignature(baseSeries, baseTags, baseCollections)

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
  combinedTags: Tag[],
  localCollections: SeriesCollection[],
  remoteCollections: SeriesCollection[],
  combinedCollections: SeriesCollection[]
): DriveConflictSummary {
  return {
    localSeries: localSeries.filter((item) => !item.deletedAt).length,
    remoteSeries: remoteSeries.filter((item) => !item.deletedAt).length,
    combinedSeries: combinedSeries.filter((item) => !item.deletedAt).length,
    localTags: localTags.filter((tag) => !tag.deletedAt).length,
    remoteTags: remoteTags.filter((tag) => !tag.deletedAt).length,
    combinedTags: combinedTags.filter((tag) => !tag.deletedAt).length,
    localCollections: localCollections.filter((collection) => !collection.deletedAt).length,
    remoteCollections: remoteCollections.filter((collection) => !collection.deletedAt).length,
    combinedCollections: combinedCollections.filter((collection) => !collection.deletedAt)
      .length
  }
}
