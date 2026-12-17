import { t } from '@/i18n'

export const APP_NAME = t('app.name_slug')

export const UI_LABELS = {
  addSeries: t('common.add_series'),
  emptyList: t('common.empty_list'),
  close: t('common.close'),
  newTag: t('common.new_tag'),
  favorites: t('common.favorites')
} as const

/** Milisegundos de un día. Base de todos los TTL expresados en días. */
export const DAY_MS = 24 * 60 * 60 * 1000

export const STORE_KEY = `${APP_NAME}:zustand`

export const DRIVE_SNAPSHOT_FILE = `${APP_NAME}.json`

export const BUSY_HISTORY_KEY = `${APP_NAME}Busy`
