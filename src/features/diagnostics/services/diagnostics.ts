import { APP_NAME } from '@/utils/constants'
import { getYouTubeProxyUrl } from '@/features/discovery/services/constants'
import { t } from '@/i18n'

const DIAGNOSTICS_STORAGE_KEY = `${APP_NAME}:diagnostics:v1`
const MAX_DIAGNOSTIC_ENTRIES = 20
const APP_VERSION =
  typeof __APP_VERSION__ === 'undefined'
    ? t('diagnostics.export.version_fallback')
    : __APP_VERSION__

export type DiagnosticSource = 'youtube' | 'sync'

export interface DiagnosticEntry {
  timestamp: string
  appVersion: string
  source: DiagnosticSource
  message: string
  code?: string
  httpStatus?: number
  proxyConfigured: boolean
  syncConnected: boolean
  syncStatus: string
}

interface RecordDiagnosticOptions {
  source: DiagnosticSource
  message: string
  code?: string
  httpStatus?: number
  syncConnected?: boolean
  syncStatus?: string
}

function readEntries(): DiagnosticEntry[] {
  try {
    const raw = window.localStorage.getItem(DIAGNOSTICS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as DiagnosticEntry[]) : []
  } catch (error) {
    console.warn('[cdramalist]', error)
    return []
  }
}

export function recordDiagnostic({
  source,
  message,
  code,
  httpStatus,
  syncConnected = false,
  syncStatus = 'unknown'
}: RecordDiagnosticOptions): void {
  const entry: DiagnosticEntry = {
    timestamp: new Date().toISOString(),
    appVersion: APP_VERSION,
    source,
    message,
    code,
    httpStatus,
    proxyConfigured: getYouTubeProxyUrl().length > 0,
    syncConnected,
    syncStatus
  }
  const entries = [...readEntries(), entry].slice(-MAX_DIAGNOSTIC_ENTRIES)

  try {
    window.localStorage.setItem(DIAGNOSTICS_STORAGE_KEY, JSON.stringify(entries))
  } catch (error) {
    console.warn('[cdramalist]', error)
  }
}

export function getDiagnosticEntries(): DiagnosticEntry[] {
  return readEntries()
}

export function exportDiagnosticLog(): void {
  const payload = {
    app: APP_NAME,
    appVersion: APP_VERSION,
    generatedAt: new Date().toISOString(),
    entries: readEntries()
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json'
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${APP_NAME}-diagnostico-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
