import type { Dispatch, SetStateAction } from 'react'
import type { SynonymCacheEntry } from '@/features/discovery/types'
import type { Series, SeriesHistoryEntry } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { DrivePersistenceState, GoogleUser } from '@/features/sync/types'
import type { LibraryViewMode, SeriesCollection } from '@/features/library/types'

export interface PersistedAppState {
  series: Series[]
  tags: Tag[]
  apiKeyOverride: string
  googleUser: GoogleUser | null
  drive: DrivePersistenceState
  synonymCache: Record<string, SynonymCacheEntry>
  autoNext: boolean
  libraryViewMode: LibraryViewMode
  collections: SeriesCollection[]
  history: SeriesHistoryEntry[]
}

export interface AppStore extends PersistedAppState {
  setSeries: Dispatch<SetStateAction<Series[]>>
  setTags: Dispatch<SetStateAction<Tag[]>>
  setApiKeyOverride: (value: string) => void
  setGoogleUser: (value: GoogleUser | null) => void
  setDrive: Dispatch<SetStateAction<DrivePersistenceState>>
  setSynonymCache: (value: Record<string, SynonymCacheEntry>) => void
  setAutoNext: (value: boolean) => void
  setLibraryViewMode: (value: LibraryViewMode) => void
  setCollections: Dispatch<SetStateAction<SeriesCollection[]>>
  setHistory: Dispatch<SetStateAction<SeriesHistoryEntry[]>>
}
