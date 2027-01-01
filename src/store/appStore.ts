import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'

import { sanitizeGoogleUser } from '@/features/sync/services/google'
import {
  isSeries,
  normalizeSeries,
  pruneDeletedSeries
} from '@/features/series/services/series'
import { normalizeTags, pruneDeletedTags } from '@/features/tags/services/tags'
import { STORE_KEY } from '@/utils/constants'
import { LEGACY_STORAGE, LEGACY_STORAGE_KEYS, STORE_VERSION } from '@/store/constants'
import { clearYouTubeCache } from '@/features/discovery/services/youtubeCache'

import type { SynonymCacheEntry } from '@/features/discovery/types'
import type { Series, SeriesHistoryEntry } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { DrivePersistenceState } from '@/features/sync/types'
import type { LibraryViewMode, SeriesCollection } from '@/features/library/types'
import type { AppStore, PersistedAppState } from '@/types/store'

const DEFAULT_DRIVE_STATE: DrivePersistenceState = {
  enabled: false,
  auto: true
}

function sanitizeSeries(value: unknown): Series[] {
  return Array.isArray(value)
    ? pruneDeletedSeries(value.filter(isSeries).map(normalizeSeries))
    : []
}

function sanitizeTags(value: unknown): Tag[] {
  return pruneDeletedTags(normalizeTags(value))
}

function sanitizeDriveState(value: unknown): DrivePersistenceState {
  if (!value || typeof value !== 'object') return DEFAULT_DRIVE_STATE

  const record = value as Record<string, unknown>
  return {
    enabled: record.enabled === true,
    auto: record.auto !== false,
    email: typeof record.email === 'string' ? record.email : undefined,
    fileId: typeof record.fileId === 'string' ? record.fileId : undefined,
    lastSyncedAt: typeof record.lastSyncedAt === 'number' ? record.lastSyncedAt : undefined,
    lastCleanupAt: typeof record.lastCleanupAt === 'number' ? record.lastCleanupAt : undefined
  }
}

function sanitizeLibraryViewMode(value: unknown): LibraryViewMode {
  return value === 'compact' || value === 'table' ? value : 'cards'
}

function sanitizeCollections(value: unknown): SeriesCollection[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    if (
      typeof record.id !== 'string' ||
      typeof record.name !== 'string' ||
      !Array.isArray(record.seriesIds)
    ) {
      return []
    }

    return [
      {
        id: record.id,
        name: record.name.trim(),
        seriesIds: record.seriesIds.filter(
          (seriesId): seriesId is string => typeof seriesId === 'string'
        ),
        createdAt: typeof record.createdAt === 'number' ? record.createdAt : Date.now(),
        updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : Date.now(),
        deletedAt: typeof record.deletedAt === 'number' ? record.deletedAt : undefined
      }
    ]
  })
}

function sanitizeHistory(value: unknown): SeriesHistoryEntry[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    if (
      typeof record.id !== 'string' ||
      typeof record.seriesId !== 'string' ||
      typeof record.seriesTitle !== 'string' ||
      typeof record.detail !== 'string' ||
      typeof record.createdAt !== 'number'
    ) {
      return []
    }
    const action = record.action
    if (
      action !== 'created' &&
      action !== 'added' &&
      action !== 'progress' &&
      action !== 'moved' &&
      action !== 'removed'
    ) {
      return []
    }
    return [
      {
        id: record.id,
        seriesId: record.seriesId,
        seriesTitle: record.seriesTitle,
        action,
        detail: record.detail,
        createdAt: record.createdAt
      }
    ]
  })
}

function sanitizeSynonymCache(value: unknown): Record<string, SynonymCacheEntry> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).flatMap(([key, entry]) => {
      if (!entry || typeof entry !== 'object') return []

      const record = entry as Record<string, unknown>
      if (
        typeof record.at !== 'number' ||
        !Array.isArray(record.synonyms) ||
        !record.synonyms.every((word) => typeof word === 'string')
      ) {
        return []
      }

      return [
        [
          key,
          {
            at: record.at,
            synonyms: record.synonyms,
            notFound: record.notFound === true
          }
        ]
      ]
    })
  )
}

function readLegacyValue(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as unknown) : undefined
  } catch (error) {
    console.warn('[cdramalist]', error)
    return undefined
  }
}

function migrateLegacyStorage(): PersistedAppState | undefined {
  const hasLegacyData = LEGACY_STORAGE_KEYS.some((key) => {
    try {
      return window.localStorage.getItem(key) !== null
    } catch (error) {
      console.warn('[cdramalist]', error)
      return false
    }
  })
  if (!hasLegacyData) return undefined

  const apiKey = readLegacyValue(LEGACY_STORAGE.apiKey)
  return {
    series: sanitizeSeries(readLegacyValue(LEGACY_STORAGE.series)),
    tags: [],
    apiKeyOverride: typeof apiKey === 'string' ? apiKey : '',
    googleUser: sanitizeGoogleUser(readLegacyValue(LEGACY_STORAGE.googleUser)),
    drive: sanitizeDriveState(readLegacyValue(LEGACY_STORAGE.drive)),
    synonymCache: sanitizeSynonymCache(readLegacyValue(LEGACY_STORAGE.synonyms)),
    autoNext: true,
    libraryViewMode: 'cards',
    collections: [],
    history: []
  }
}

const storage: StateStorage = {
  getItem(name) {
    try {
      const stored = window.localStorage.getItem(name)
      if (stored !== null) return stored

      const legacyState = migrateLegacyStorage()
      if (!legacyState) return null

      const migrated = JSON.stringify({
        state: legacyState,
        version: STORE_VERSION
      })
      window.localStorage.setItem(name, migrated)
      for (const key of LEGACY_STORAGE_KEYS) window.localStorage.removeItem(key)
      return migrated
    } catch (error) {
      console.warn('[cdramalist]', error)
      return null
    }
  },
  setItem(name, value) {
    try {
      window.localStorage.setItem(name, value)
    } catch (error) {
      console.warn('[cdramalist]', error)
    }
  },
  removeItem(name) {
    try {
      window.localStorage.removeItem(name)
    } catch (error) {
      console.warn('[cdramalist]', error)
    }
  }
}

export const useAppStore = create<AppStore>()(
  persist<AppStore, [], [], PersistedAppState>(
    (set) => ({
      series: [],
      tags: [],
      apiKeyOverride: '',
      googleUser: null,
      drive: DEFAULT_DRIVE_STATE,
      synonymCache: {},
      autoNext: true,
      libraryViewMode: 'cards',
      collections: [],
      history: [],
      setSeries: (next) => {
        clearYouTubeCache()
        set((state) => ({
          series:
            typeof next === 'function'
              ? (next as (current: Series[]) => Series[])(state.series)
              : next
        }))
      },
      setTags: (next) =>
        set((state) => ({
          tags:
            typeof next === 'function' ? (next as (current: Tag[]) => Tag[])(state.tags) : next
        })),
      setApiKeyOverride: (apiKeyOverride) => set({ apiKeyOverride }),
      setGoogleUser: (googleUser) => set({ googleUser }),
      setDrive: (next) =>
        set((state) => ({
          drive:
            typeof next === 'function'
              ? (next as (current: DrivePersistenceState) => DrivePersistenceState)(
                  state.drive
                )
              : next
        })),
      setSynonymCache: (synonymCache) => set({ synonymCache }),
      setAutoNext: (autoNext) => set({ autoNext }),
      setLibraryViewMode: (libraryViewMode) => set({ libraryViewMode }),
      setCollections: (next) =>
        set((state) => ({
          collections: typeof next === 'function' ? next(state.collections) : next
        })),
      setHistory: (next) =>
        set((state) => ({
          history: typeof next === 'function' ? next(state.history) : next
        }))
    }),
    {
      name: STORE_KEY,
      version: STORE_VERSION,
      storage: createJSONStorage<PersistedAppState>(() => storage),
      partialize: ({
        series,
        tags,
        apiKeyOverride,
        googleUser,
        drive,
        synonymCache,
        autoNext,
        libraryViewMode,
        collections,
        history
      }) => ({
        series,
        tags,
        apiKeyOverride,
        googleUser,
        drive,
        synonymCache,
        autoNext,
        libraryViewMode,
        collections,
        history
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<PersistedAppState>
        return {
          ...current,
          series: sanitizeSeries(saved.series ?? current.series),
          tags: sanitizeTags(saved.tags ?? current.tags),
          apiKeyOverride:
            typeof saved.apiKeyOverride === 'string'
              ? saved.apiKeyOverride
              : current.apiKeyOverride,
          googleUser:
            'googleUser' in saved ? sanitizeGoogleUser(saved.googleUser) : current.googleUser,
          drive: sanitizeDriveState(saved.drive ?? current.drive),
          synonymCache: sanitizeSynonymCache(saved.synonymCache ?? current.synonymCache),
          autoNext: typeof saved.autoNext === 'boolean' ? saved.autoNext : current.autoNext,
          libraryViewMode: sanitizeLibraryViewMode(saved.libraryViewMode),
          collections: sanitizeCollections(saved.collections),
          history: sanitizeHistory(saved.history)
        }
      }
    }
  )
)
