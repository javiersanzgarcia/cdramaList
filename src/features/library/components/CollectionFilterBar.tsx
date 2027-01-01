import { t } from '@/i18n'

import type React from 'react'
import type { SeriesCollection } from '@/features/library/types'

interface CollectionFilterBarProps {
  collections: SeriesCollection[]
  value: string
  onChange: (value: string) => void
  onManage: () => void
}

export const CollectionFilterBar: React.FC<CollectionFilterBarProps> = ({
  collections,
  value,
  onChange,
  onManage
}) => (
  <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
    <button
      type="button"
      onClick={() => onChange('all')}
      aria-pressed={value === 'all'}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
        value === 'all'
          ? 'border-brand bg-brand/15 text-brand-soft'
          : 'border-line text-ink-muted'
      }`}
    >
      {t('library.list.all_collections')}
    </button>
    {collections
      .filter((collection) => !collection.deletedAt)
      .map((collection) => (
        <button
          key={collection.id}
          type="button"
          onClick={() => onChange(collection.id)}
          aria-pressed={value === collection.id}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
            value === collection.id
              ? 'border-brand bg-brand/15 text-brand-soft'
              : 'border-line text-ink-muted'
          }`}
        >
          {collection.name}
        </button>
      ))}
    <button
      type="button"
      onClick={onManage}
      className="shrink-0 rounded-full border border-dashed border-line px-3 py-1.5 text-xs font-semibold text-ink-subtle"
    >
      {t('library.list.manage_collections')}
    </button>
  </div>
)
