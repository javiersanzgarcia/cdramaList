import { useState } from 'react'

import { useAppStore } from '@/store/appStore'
import { useSheet } from '@/hooks/useSheet'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'
import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'
import type { SeriesCollection } from '@/features/library/types'

interface CollectionManagerSheetProps {
  series: Series[]
  onClose: () => void
}

export const CollectionManagerSheet: React.FC<CollectionManagerSheetProps> = ({
  series,
  onClose
}) => {
  const collections = useAppStore((state) => state.collections)
  const setCollections = useAppStore((state) => state.setCollections)
  const [name, setName] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  useSheet(onClose)
  const dialogRef = useDialogFocus<HTMLDivElement>()

  const activeCollections = collections.filter((collection) => !collection.deletedAt)

  function createCollection() {
    const cleanName = name.trim()
    if (!cleanName) return
    const now = Date.now()
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `collection_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`
    setCollections((current) => [
      ...current,
      { id, name: cleanName, seriesIds: [], createdAt: now, updatedAt: now }
    ])
    setName('')
    setExpandedId(id)
  }

  function renameCollection(collection: SeriesCollection, value: string) {
    const cleanName = value.trim()
    if (!cleanName) return
    setCollections((current) =>
      current.map((item) =>
        item.id === collection.id ? { ...item, name: cleanName, updatedAt: Date.now() } : item
      )
    )
  }

  function deleteCollection(collection: SeriesCollection) {
    if (!window.confirm(`¿Eliminar la colección «${collection.name}»?`)) return
    setCollections((current) =>
      current.map((item) =>
        item.id === collection.id
          ? { ...item, deletedAt: Date.now(), updatedAt: Date.now() }
          : item
      )
    )
  }

  function toggleSeries(collection: SeriesCollection, seriesId: string) {
    setCollections((current) =>
      current.map((item) => {
        if (item.id !== collection.id) return item
        const includes = item.seriesIds.includes(seriesId)
        return {
          ...item,
          seriesIds: includes
            ? item.seriesIds.filter((id) => id !== seriesId)
            : [...item.seriesIds, seriesId],
          updatedAt: Date.now()
        }
      })
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="collections-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={UI_LABELS.close}
        className="absolute inset-0 animate-fade-in bg-overlay/70 backdrop-blur-sm"
      />
      <div
        ref={dialogRef}
        className="no-scrollbar relative max-h-[92dvh] w-full max-w-md animate-sheet-up overflow-y-auto rounded-t-3xl border-t border-line bg-surface pb-[calc(env(safe-area-inset-bottom)+1rem)]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/95 px-4 py-3 backdrop-blur-xl">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-bright">
              {t('library.collection_manager.eyebrow')}
            </p>
            <h2 id="collections-title" className="text-lg font-bold text-ink-strong">
              {t('library.collection_manager.title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={UI_LABELS.close}
            className="grid size-9 place-items-center rounded-full bg-surface-raised text-ink-soft"
          >
            <Icon.X className="size-5" />
          </button>
        </div>

        <div className="space-y-3 px-4 pt-4">
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') createCollection()
              }}
              placeholder={t('library.collection_manager.new_collection_placeholder')}
              className="min-w-0 flex-1 rounded-xl border border-line bg-canvas/70 px-3 py-2 text-sm text-ink"
            />
            <button
              type="button"
              onClick={createCollection}
              disabled={!name.trim()}
              className="rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-ink-bright disabled:opacity-40"
            >
              {t('library.collection_manager.create_button')}
            </button>
          </div>

          {activeCollections.length === 0 ? (
            <p className="rounded-2xl border border-line bg-canvas/60 p-3 text-xs text-ink-muted">
              {t('library.collection_manager.empty_hint')}
            </p>
          ) : (
            activeCollections.map((collection) => {
              const expanded = expandedId === collection.id
              return (
                <div
                  key={collection.id}
                  className="rounded-2xl border border-line bg-canvas/60 p-3"
                >
                  <div className="flex items-center gap-2">
                    <input
                      value={collection.name}
                      onChange={(event) => renameCollection(collection, event.target.value)}
                      aria-label={`Nombre de ${collection.name}`}
                      className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-ink"
                    />
                    <span className="text-[11px] text-ink-faint">
                      {collection.seriesIds.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : collection.id)}
                      aria-label={
                        expanded
                          ? t('library.collection_manager.collapse_aria')
                          : t('library.collection_manager.edit_aria')
                      }
                      className="grid size-8 place-items-center rounded-full bg-surface-raised text-ink-muted"
                    >
                      <Icon.ChevronDown
                        className={`size-4 transition ${expanded ? 'rotate-180' : ''}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCollection(collection)}
                      aria-label={`Eliminar ${collection.name}`}
                      className="grid size-8 place-items-center rounded-full text-danger-soft"
                    >
                      <Icon.Trash className="size-4" />
                    </button>
                  </div>

                  {expanded && (
                    <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
                      {series.map((item) => {
                        const included = collection.seriesIds.includes(item.id)
                        return (
                          <label
                            key={item.id}
                            className="flex items-center gap-2 rounded-xl px-2 py-2 text-xs text-ink-soft hover:bg-surface-raised"
                          >
                            <input
                              type="checkbox"
                              checked={included}
                              onChange={() => toggleSeries(collection, item.id)}
                              className="accent-brand"
                            />
                            <span className="truncate">{item.title}</span>
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
