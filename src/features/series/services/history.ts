import type {
  SeriesHistoryAction,
  SeriesHistoryEntry
} from '@/features/series/types'

export const MAX_HISTORY_ENTRIES = 100

export function createHistoryEntry(
  seriesId: string,
  seriesTitle: string,
  action: SeriesHistoryAction,
  detail: string,
  createdAt = Date.now()
): SeriesHistoryEntry {
  return {
    id: `${createdAt.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    seriesId,
    seriesTitle,
    action,
    detail,
    createdAt
  }
}

export function appendHistory(
  history: SeriesHistoryEntry[],
  entry: SeriesHistoryEntry
): SeriesHistoryEntry[] {
  return [entry, ...history].slice(0, MAX_HISTORY_ENTRIES)
}
