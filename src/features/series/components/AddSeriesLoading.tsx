import type React from 'react'

interface AddSeriesLoadingProps {
  message: string
  onCancel: () => void
}

export const AddSeriesLoading: React.FC<AddSeriesLoadingProps> = ({ message, onCancel }) => {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <div className="size-12 animate-spin rounded-full border-2 border-line-strong border-t-brand" />
      <p className="mt-4 text-sm font-medium text-ink-strong">{message}</p>
      <p className="mt-1 text-xs text-ink-subtle">Esto puede tardar unos segundos.</p>
      <button
        type="button"
        onClick={onCancel}
        className="mt-6 text-xs font-medium text-ink-subtle transition hover:text-ink-soft"
      >
        Cancelar
      </button>
    </div>
  )
}
