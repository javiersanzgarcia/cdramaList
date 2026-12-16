export {
  clearPlaybackPositions,
  nextPartIndex,
  normalizePlaybackPosition,
  pickPlaybackPosition,
  resumeSeconds,
  setPlaybackPosition
} from '@/features/series/services/seriesPlayback'
export {
  continueWatching,
  filterSeries,
  filterSeriesAdvanced,
  groupSeries,
  isSeriesComplete,
  progressLabel,
  progressPercent,
  seriesStatus,
  sortSeries,
  sortSeriesByRecent,
  suggestPendingSeries,
  watchedCount
} from '@/features/series/services/seriesProgress'
export {
  createSeries,
  findExistingSeries,
  mergeSeries,
  resolveSeriesForSave
} from '@/features/series/services/seriesCreation'
export {
  applyPartDurations,
  applyPartMeta,
  clearRemovedParts,
  collectSeriesChannels,
  filterRemovedParts,
  mergeParts,
  reconcileCompletedStatus
} from '@/features/series/services/seriesParts'
export {
  cleanupUnavailableVideos,
  isSeries,
  normalizeSeries,
  pruneDeletedSeries
} from '@/features/series/services/seriesNormalization'
export {
  combineSeries,
  mergeSeriesCollections
} from '@/features/series/services/seriesSync'
export { selectFavoritesForRefresh } from '@/features/series/services/seriesFavorites'
export { recommendSimilarSeries } from '@/features/series/services/seriesRecommendations'
export {
  learnKeywordConfidence,
  mergeAliasesWithParts,
  normalizeAliases,
  normalizeDiscardedCandidates,
  normalizeKeywordConfidence,
  normalizeRemovedParts,
  youtubeTitleAliases
} from '@/features/series/services/seriesMetadata'
