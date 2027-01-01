import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { Tag } from '@/features/tags/types'

interface TagFilterBarProps {
  tags: Tag[]
  value: string
  onChange: (value: string) => void
  onManage: () => void
}

export const TagFilterBar: React.FC<TagFilterBarProps> = ({
  tags,
  value,
  onChange,
  onManage
}) => {
  const activeTags = tags.filter((tag) => !tag.deletedAt)

  return (
    <div className="no-scrollbar -mx-4 mt-3 px-4 pointer-coarse:overflow-x-auto">
      <div className="flex flex-wrap items-center gap-1.5 pb-0.5 pointer-coarse:w-max pointer-coarse:flex-nowrap">
        <button
          type="button"
          onClick={() => onChange('all')}
          aria-pressed={value === 'all'}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
            value === 'all'
              ? 'border-brand bg-brand/15 text-brand-softest'
              : 'border-line text-ink-muted hover:border-line-strong hover:text-ink-bright'
          }`}
        >
          {t('tags.filter.all')}
        </button>

        {activeTags.map((tag) => {
          const active = value === tag.id

          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => onChange(tag.id)}
              aria-pressed={active}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                active
                  ? 'border-brand bg-brand/15 text-brand-softest'
                  : 'border-line text-ink-muted hover:border-line-strong hover:text-ink-bright'
              }`}
            >
              <Icon.Tag className="size-3" />
              {tag.name}
            </button>
          )
        })}

        <button
          type="button"
          onClick={onManage}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line/70 border-dashed px-3 py-1.5 text-xs font-semibold text-ink-subtle transition hover:border-line-strong hover:text-ink-bright active:scale-95"
        >
          <Icon.Pencil className="size-3" />
          {t('tags.filter.manage')}
        </button>
      </div>
    </div>
  )
}
