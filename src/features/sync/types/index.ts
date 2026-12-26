import type { Dispatch, SetStateAction } from 'react'
import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { SeriesCollection } from '@/features/library/types'
import type { YouTubeUsage } from '@/features/discovery/types'

export interface GoogleUser {
  sub: string
  name: string
  email: string
  picture?: string
}

export interface DriveCleanupResult {
  removedSeries: number
  unavailableParts: number
}

export interface DrivePersistenceState {
  enabled: boolean
  auto: boolean
  email?: string
  fileId?: string
  lastSyncedAt?: number
  lastCleanupAt?: number
  lastCleanupResult?: DriveCleanupResult
}

export interface SyncMessage {
  kind: 'ok' | 'error' | 'info'
  text: string
}

export type DriveErrorCode = 'auth' | 'permission' | 'network' | 'format' | 'notfound'

export interface AccessToken {
  token: string
  expiresAt: number
}

export interface DriveSnapshot {
  fileId: string
  series: Series[]
  tags: Tag[]
  collections?: SeriesCollection[]
  youtubeUsage?: YouTubeUsage
  exportedAt?: string
}

export interface SnapshotIntegrity {
  algorithm: 'sha256'
  hash: string
}

export interface SnapshotPayload {
  app: string
  version: number
  exportedAt: string
  series: Series[]
  tags: Tag[]
  collections?: SeriesCollection[]
  youtubeUsage?: YouTubeUsage
  integrity?: SnapshotIntegrity
}

export interface EncryptedBackup {
  format: string
  version: number
  kdf: string
  iterations: number
  salt: string
  iv: string
  ciphertext: string
}

export type DriveSyncStatus = 'disconnected' | 'connecting' | 'syncing' | 'synced' | 'error'

export type DriveConflictChoice = 'merge' | 'local' | 'remote'

export interface DriveConflictSummary {
  localSeries: number
  remoteSeries: number
  combinedSeries: number
  localTags: number
  remoteTags: number
  combinedTags: number
  localCollections: number
  remoteCollections: number
  combinedCollections: number
}

export interface DriveSync {
  configured: boolean
  connected: boolean
  auto: boolean
  dirty: boolean
  busy: boolean
  status: DriveSyncStatus
  email: string | null
  lastSyncedAt: number | null
  lastCleanupAt: number | null
  lastCleanupResult: DriveCleanupResult | null
  message: SyncMessage | null
  conflict: DriveConflictSummary | null
  connect: () => Promise<boolean>
  disconnect: () => void
  syncNow: (seriesOverride?: Series[], tagsOverride?: Tag[]) => Promise<boolean>
  upload: () => Promise<void>
  download: () => Promise<void>
  resolveConflict: (choice: DriveConflictChoice) => Promise<void>
  setAuto: (auto: boolean) => void
}

export interface UseDriveSyncOptions {
  clientId: string
  series: Series[]
  setSeries: Dispatch<SetStateAction<Series[]>>
  tags: Tag[]
  setTags: Dispatch<SetStateAction<Tag[]>>
  collections: SeriesCollection[]
  setCollections: Dispatch<SetStateAction<SeriesCollection[]>>
  onUser: (user: GoogleUser | null) => void
}
