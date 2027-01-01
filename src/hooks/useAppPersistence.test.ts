import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'

import { decryptBackup } from '@/features/sync/services/backupCrypto'
import { useAppPersistence } from '@/hooks/useAppPersistence'

import type { Series } from '@/features/series/types'

const series: Series = {
  id: 's1',
  title: 'Serie de prueba',
  aliases: [],
  channelTitle: 'Canal',
  parts: [],
  watched: [],
  favorite: false,
  createdAt: 1,
  updatedAt: 1
}

function makeHook() {
  const noop = vi.fn()
  return renderHook(() =>
    useAppPersistence({
      allSeries: [series],
      allTags: [],
      collections: [],
      history: [],
      updateSeries: noop,
      setTags: noop,
      setCollections: noop,
      setHistory: noop,
      setTagFilter: noop,
      setListFilter: noop,
      setListQuery: noop,
      setListSort: noop,
      setTagManagerOpen: noop,
      setSelectedSeriesId: noop,
      setPlayer: noop,
      setReviewQueue: noop,
      setReviewCandidates: noop,
      setReviewActiveId: noop,
      setAddOpen: noop,
      setAddTargetId: noop
    })
  )
}

describe('exportación cifrada', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('incluye las series en la copia cifrada', async () => {
    const captured: { blob?: Blob | MediaSource } = {}
    vi.spyOn(URL, 'createObjectURL').mockImplementation((value) => {
      captured.blob = value
      return 'blob:test'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)

    const { result } = makeHook()
    await result.current.exportEncryptedData('clave')

    if (!captured.blob || !(captured.blob instanceof Blob)) {
      throw new Error('No se generó la copia cifrada')
    }
    const decrypted = JSON.parse(await decryptBackup(await captured.blob.text(), 'clave'))
    expect(decrypted.series).toHaveLength(1)
    expect(decrypted.integrity.algorithm).toBe('sha256')
  })
})
