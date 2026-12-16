import type React from 'react'
import * as Icon from '@/components/Icons'

interface SeriesFooterActionsProps {
  confirmingDelete: boolean
  onAddParts: () => void
  onDelete: () => void
  onShare: () => void
}

export const SeriesFooterActions: React.FC<SeriesFooterActionsProps> = ({
  confirmingDelete,
  onAddParts,
  onDelete,
  onShare
}) => {
  return (
    <div className="mt-2 space-y-2">
      <button
        type="button"
        onClick={onAddParts}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99]"
      >
        <Icon.Plus className="size-4" />
        Añadir partes a esta serie
      </button>

      <button
        type="button"
        onClick={onShare}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3 text-sm font-semibold text-ink-soft"
      >
        <Icon.Upload className="size-4" />
        Compartir serie
      </button>

      <button
        type="button"
        onClick={onDelete}
        className={`flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition active:scale-[0.99] ${
          confirmingDelete
            ? 'border-brand bg-brand text-ink-bright hover:bg-brand-bright'
            : 'border-line text-ink-muted hover:border-brand/40 hover:text-brand-soft'
        }`}
      >
        <Icon.Trash className="size-4" />
        {confirmingDelete ? 'Pulsa otra vez para borrar la serie' : 'Borrar serie'}
      </button>
    </div>
  )
}
