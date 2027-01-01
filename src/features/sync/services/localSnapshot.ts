import { APP_NAME } from '@/utils/constants'
import { isSeries, normalizeSeries } from '@/features/series/services/seriesNormalization'
import { normalizeTags } from '@/features/tags/services/tags'
import { normalizeCollections } from '@/features/library/services/collections'
import { t } from '@/i18n'

import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { SeriesCollection } from '@/features/library/types'
import type { SeriesHistoryEntry } from '@/features/series/types'

export type LocalSnapshotLabel = 'import' | 'restore' | 'reset'

export interface LocalSnapshot {
  label: LocalSnapshotLabel
  createdAt: number
  series: Series[]
  tags: Tag[]
  collections: SeriesCollection[]
  history: SeriesHistoryEntry[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

const DB_NAME = `${APP_NAME}-snapshots`
const STORE_NAME = 'snapshots'
const SNAPSHOT_KEY = 'last'
const DB_VERSION = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(request.error ?? new Error(t('sync.local_snapshot.open_failed')))
  })
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(request.error ?? new Error(t('sync.local_snapshot.idb_error')))
  })
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb()
  try {
    const tx = db.transaction(STORE_NAME, mode)
    const store = tx.objectStore(STORE_NAME)
    const result = await requestToPromise(run(store))
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error(t('sync.local_snapshot.idb_error')))
      tx.onabort = () => reject(tx.error ?? new Error(t('sync.local_snapshot.idb_error')))
    })
    return result
  } finally {
    db.close()
  }
}

export async function saveLocalSnapshot(snapshot: LocalSnapshot): Promise<void> {
  await withStore('readwrite', (store) => store.put(snapshot, SNAPSHOT_KEY))
}

export async function getLastLocalSnapshot(): Promise<LocalSnapshot | null> {
  const value = await withStore<LocalSnapshot | undefined>('readonly', (store) =>
    store.get(SNAPSHOT_KEY)
  )
  if (!value || typeof value !== 'object') return null
  if (!Array.isArray(value.series) || !Array.isArray(value.tags)) return null
  return {
    ...value,
    collections: Array.isArray(value.collections) ? value.collections : [],
    history: Array.isArray(value.history) ? (value.history as SeriesHistoryEntry[]) : []
  }
}

export async function clearLocalSnapshot(): Promise<void> {
  await withStore('readwrite', (store) => store.delete(SNAPSHOT_KEY))
}

const SYNC_BASE_KEY = 'sync-base'

export interface SyncBaseSnapshot {
  series: Series[]
  tags: Tag[]
  collections: SeriesCollection[]
}

export async function saveSyncBase(snapshot: SyncBaseSnapshot): Promise<void> {
  await withStore('readwrite', (store) => store.put(snapshot, SYNC_BASE_KEY))
}

export async function getSyncBase(): Promise<SyncBaseSnapshot | null> {
  try {
    const value = await withStore<unknown>('readonly', (store) => store.get(SYNC_BASE_KEY))
    if (!isRecord(value)) return null
    const { series, tags, collections } = value
    if (!Array.isArray(series) || !Array.isArray(tags)) return null
    return {
      series: series.filter(isSeries).map(normalizeSeries),
      tags: normalizeTags(tags),
      collections: normalizeCollections(collections)
    }
  } catch (cause) {
    console.warn('[cdramalist]', cause)
    return null
  }
}

export async function clearSyncBase(): Promise<void> {
  try {
    await withStore('readwrite', (store) => store.delete(SYNC_BASE_KEY))
  } catch (cause) {
    console.warn('[cdramalist]', cause)
  }
}
