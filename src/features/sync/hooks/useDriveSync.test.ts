import { act, renderHook } from '@testing-library/react'
import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { SeriesCollection } from '@/features/library/types'
import { useAppStore } from '@/store/appStore'
import { useDriveSync } from '@/features/sync/hooks/useDriveSync'
import { pullFromDrive, pushToDrive } from '@/features/sync/services/drive'

const mocks = vi.hoisted(() => ({
  connectedRef: { current: true },
  getToken: vi.fn(),
  authenticate: vi.fn(),
  clearAuthentication: vi.fn(),
  revokeCurrentToken: vi.fn(),
  saveLocalSnapshot: vi.fn()
}))

vi.mock('@/features/sync/hooks/useDriveAuth', () => ({
  useDriveAuth: () => ({
    connectedRef: mocks.connectedRef,
    getToken: mocks.getToken,
    authenticate: mocks.authenticate,
    clearAuthentication: mocks.clearAuthentication,
    revokeCurrentToken: mocks.revokeCurrentToken
  })
}))

vi.mock('@/features/sync/services/drive', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/sync/services/drive')>()
  return {
    ...actual,
    pullFromDrive: vi.fn(),
    pushToDrive: vi.fn()
  }
})

vi.mock('@/features/sync/services/localSnapshot', () => ({
  saveLocalSnapshot: mocks.saveLocalSnapshot
}))

vi.mock('@/features/discovery/hooks/useYouTubeConfiguration', () => ({
  useYouTubeConfiguration: () => ({ apiKey: 'youtube-key' })
}))

function makeSeries(id: string, title: string): Series {
  return {
    id,
    title,
    aliases: [],
    channelTitle: 'Canal',
    parts: [],
    watched: [],
    favorite: false,
    createdAt: 1,
    updatedAt: 1
  }
}

describe('useDriveSync', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.connectedRef.current = true
    mocks.getToken.mockResolvedValue('token')
    mocks.authenticate.mockResolvedValue('token')
    mocks.saveLocalSnapshot.mockResolvedValue(undefined)
    vi.mocked(pushToDrive).mockResolvedValue('file-id')
    useAppStore.setState({
      drive: {
        enabled: false,
        auto: false,
        lastCleanupAt: Date.now()
      }
    })
  })

  it('detiene la sincronización ante divergencia y permite resolverla combinando', async () => {
    const base = makeSeries('s1', 'Original')
    const local = makeSeries('s1', 'Local')
    const remote = makeSeries('s1', 'Drive')
    let currentSeries = [base]
    const setSeries = vi.fn((next: Series[] | ((current: Series[]) => Series[])) => {
      currentSeries = typeof next === 'function' ? next(currentSeries) : next
    })
    const setTags = vi.fn()
    const tags: Tag[] = []
    const collections: SeriesCollection[] = []
    const setCollections = vi.fn()

    vi.mocked(pullFromDrive)
      .mockResolvedValueOnce({ fileId: 'file-id', series: [base], tags: [] })
      .mockResolvedValueOnce({ fileId: 'file-id', series: [remote], tags: [] })

    const { result } = renderHook(() =>
      useDriveSync({
        clientId: 'client-id',
        series: [base],
        setSeries,
        tags,
        setTags,
        collections,
        setCollections,
        onUser: vi.fn()
      })
    )

    await act(async () => {
      await expect(result.current.syncNow()).resolves.toBe(true)
    })
    vi.mocked(pushToDrive).mockClear()

    await act(async () => {
      await expect(result.current.syncNow([local], [])).resolves.toBe(false)
    })

    expect(result.current.conflict).toEqual({
      localSeries: 1,
      remoteSeries: 1,
      combinedSeries: 1,
      localTags: 0,
      remoteTags: 0,
      combinedTags: 0,
      localCollections: 0,
      remoteCollections: 0,
      combinedCollections: 0
    })
    expect(pushToDrive).not.toHaveBeenCalled()

    await act(async () => {
      await result.current.resolveConflict('merge')
    })

    expect(pushToDrive).toHaveBeenCalledWith(
      'token',
      expect.arrayContaining([expect.objectContaining({ id: 's1' })]),
      [],
      'file-id',
      [],
      false,
      expect.objectContaining({ count: expect.any(Number), day: expect.any(String) })
    )
    expect(result.current.conflict).toBeNull()
    expect(currentSeries).toHaveLength(1)
  })
})
