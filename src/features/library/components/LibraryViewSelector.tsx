import type React from 'react'
import type { LibraryViewMode } from '@/features/library/types'
import * as Icon from '@/components/Icons'

interface LibraryViewSelectorProps {
  value: LibraryViewMode
  onChange: (value: LibraryViewMode) => void
}

const OPTIONS: Array<{ value: LibraryViewMode; label: string }> = [
  { value: 'cards', label: 'Tarjetas' },
  { value: 'compact', label: 'Lista' },
  { value: 'table', label: 'Tabla' }
]

export const LibraryViewSelector: React.FC<LibraryViewSelectorProps> = ({
  value,
  onChange
}) => (
  <div className="mt-3 flex rounded-xl border border-line bg-surface/60 p-1">
    {OPTIONS.map((option) => (
      <button
        key={option.value}
        type="button"
        onClick={() => onChange(option.value)}
        aria-pressed={value === option.value}
        className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
          value === option.value
            ? 'bg-brand/15 text-brand-soft'
            : 'text-ink-muted hover:text-ink'
        }`}
      >
        {option.value === 'cards' ? (
          <Icon.Bookmark className="size-3.5" />
        ) : option.value === 'compact' ? (
          <Icon.ListIcon className="size-3.5" />
        ) : (
          <Icon.Tag className="size-3.5" />
        )}
        {option.label}
      </button>
    ))}
  </div>
)
