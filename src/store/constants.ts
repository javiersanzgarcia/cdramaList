import { APP_NAME } from '@/utils/constants'

export const STORE_VERSION = 1

export const LEGACY_STORAGE = {
  series: `${APP_NAME}:series`,
  apiKey: `${APP_NAME}:apiKey`,
  googleUser: `${APP_NAME}:googleUser`,
  drive: `${APP_NAME}:drive`,
  synonyms: `${APP_NAME}:synonyms:v1`
} as const

export const LEGACY_STORAGE_KEYS = Object.values(LEGACY_STORAGE)

export const LEGACY_CLEANUP_KEYS = [
  `${APP_NAME}:syncConfig`,
  `${APP_NAME}:syncDirty`,
  `${APP_NAME}:googleClientId`
]
