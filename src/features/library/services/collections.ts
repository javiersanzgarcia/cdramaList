import type { SeriesCollection } from '@/features/library/types'

export function normalizeCollections(value: unknown): SeriesCollection[] {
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
        seriesIds: [
          ...new Set(
            record.seriesIds.filter(
              (seriesId): seriesId is string => typeof seriesId === 'string'
            )
          )
        ],
        createdAt: typeof record.createdAt === 'number' ? record.createdAt : Date.now(),
        updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : Date.now(),
        deletedAt: typeof record.deletedAt === 'number' ? record.deletedAt : undefined
      }
    ]
  })
}

export function pruneDeletedCollections(collections: SeriesCollection[]): SeriesCollection[] {
  return collections.filter((collection) => collection.deletedAt == null)
}

export function mergeCollections(
  current: SeriesCollection[],
  incoming: SeriesCollection[],
  base: SeriesCollection[] = []
): SeriesCollection[] {
  const byId = new Map(base.map((collection) => [collection.id, collection]))
  const currentById = new Map(current.map((collection) => [collection.id, collection]))
  const incomingById = new Map(incoming.map((collection) => [collection.id, collection]))
  const ids = new Set([...currentById.keys(), ...incomingById.keys()])

  return [...ids].flatMap((id) => {
    const local = currentById.get(id)
    const remote = incomingById.get(id)
    const original = byId.get(id)
    const localDeleted = local?.deletedAt != null
    const remoteDeleted = remote?.deletedAt != null

    if (localDeleted && remoteDeleted) return []
    if (localDeleted) {
      return remote && remote.updatedAt >= (local.updatedAt ?? 0) ? [remote] : []
    }
    if (remoteDeleted) {
      return local && local.updatedAt >= (remote.updatedAt ?? 0) ? [local] : []
    }

    if (!local) return remote ? [remote] : []
    if (!remote) return [local]
    const newer = remote.updatedAt > local.updatedAt ? remote : local
    const older = newer === remote ? local : remote
    const name =
      original && local.name === original.name
        ? remote.name
        : original && remote.name === original.name
          ? local.name
          : newer.name
    const seriesIds = [...new Set([...local.seriesIds, ...remote.seriesIds])]

    return [
      {
        ...older,
        ...newer,
        name,
        seriesIds,
        createdAt: Math.min(local.createdAt, remote.createdAt),
        updatedAt: Math.max(local.updatedAt, remote.updatedAt)
      }
    ]
  })
}
