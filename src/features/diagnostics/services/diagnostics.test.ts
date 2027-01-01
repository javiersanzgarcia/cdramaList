import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  exportDiagnosticLog,
  getDiagnosticEntries,
  recordDiagnostic
} from '@/features/diagnostics/services/diagnostics'
import { setYouTubeProxyUrl } from '@/features/discovery/services/constants'

describe('diagnostics', () => {
  afterEach(() => {
    window.localStorage.clear()
    setYouTubeProxyUrl('')
    vi.restoreAllMocks()
  })

  it('guarda errores recientes sin incluir claves ni URLs', () => {
    setYouTubeProxyUrl('https://proxy.example.test')
    recordDiagnostic({
      source: 'youtube',
      message: 'La clave del Worker no tiene acceso.',
      code: 'forbidden',
      httpStatus: 403,
      syncConnected: true,
      syncStatus: 'synced'
    })

    const entries = getDiagnosticEntries()
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      source: 'youtube',
      code: 'forbidden',
      httpStatus: 403,
      proxyConfigured: true,
      syncConnected: true,
      syncStatus: 'synced'
    })
    expect(JSON.stringify(entries)).not.toContain('proxy.example.test')
    expect(JSON.stringify(entries)).not.toContain('AIza')
  })

  it('exporta el registro con versión y fecha', async () => {
    const captured: { blob?: Blob } = {}
    vi.spyOn(URL, 'createObjectURL').mockImplementation((value) => {
      captured.blob = value as Blob
      return 'blob:diagnostics'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)

    exportDiagnosticLog()

    expect(captured.blob).toBeInstanceOf(Blob)
    const exported = JSON.parse((await captured.blob?.text()) ?? '{}') as {
      appVersion: string
      generatedAt: string
      entries: unknown[]
    }
    expect(exported.appVersion).toBeTruthy()
    expect(exported.generatedAt).toBeTruthy()
    expect(exported.entries).toEqual([])
  })
})
