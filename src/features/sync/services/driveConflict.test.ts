import {
  hasDriveConflict,
  summarizeDriveConflict
} from '@/features/sync/services/driveConflict'

import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { SeriesCollection } from '@/features/library/types'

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

function makeTag(id: string, name: string): Tag {
  return {
    id,
    name,
    createdAt: 1,
    updatedAt: 1
  }
}

function makeCollection(id: string, name: string): SeriesCollection {
  return {
    id,
    name,
    seriesIds: [],
    createdAt: 1,
    updatedAt: 1
  }
}

describe('drive conflicts', () => {
  const baseSeries = [makeSeries('s1', 'Original')]
  const baseTags = [makeTag('t1', 'Original')]
  const baseCollections = [makeCollection('c1', 'Original')]

  it('detecta cambios independientes en local y Drive', () => {
    expect(
      hasDriveConflict(
        [makeSeries('s1', 'Local')],
        baseTags,
        [makeSeries('s1', 'Drive')],
        baseTags,
        baseCollections,
        baseCollections,
        baseSeries,
        baseTags,
        baseCollections
      )
    ).toBe(true)
  })

  it('no detecta conflicto cuando solo cambió un lado', () => {
    expect(
      hasDriveConflict(
        [makeSeries('s1', 'Local')],
        baseTags,
        baseSeries,
        baseTags,
        baseCollections,
        baseCollections,
        baseSeries,
        baseTags,
        baseCollections
      )
    ).toBe(false)
  })

  it('resume los datos locales, remotos y combinados', () => {
    expect(
      summarizeDriveConflict(
        [makeSeries('s1', 'Local')],
        [makeTag('t1', 'Local')],
        [makeSeries('s2', 'Drive')],
        [makeTag('t2', 'Drive')],
        [makeSeries('s1', 'Local'), makeSeries('s2', 'Drive')],
        [makeTag('t1', 'Local'), makeTag('t2', 'Drive')],
        [makeCollection('c1', 'Local')],
        [makeCollection('c2', 'Drive')],
        [makeCollection('c1', 'Local'), makeCollection('c2', 'Drive')]
      )
    ).toEqual({
      localSeries: 1,
      remoteSeries: 1,
      combinedSeries: 2,
      localTags: 1,
      remoteTags: 1,
      combinedTags: 2,
      localCollections: 1,
      remoteCollections: 1,
      combinedCollections: 2
    })
  })
})
