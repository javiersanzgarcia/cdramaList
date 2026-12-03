import type React from 'react'
import { useCallback, useState } from 'react'

interface PlayerDescriptionProps {
  description: string
  loading: boolean
}

export const PlayerDescription: React.FC<PlayerDescriptionProps> = ({
  description,
  loading
}) => {
  const [expanded, setExpanded] = useState(false)
  const [canExpand, setCanExpand] = useState(false)

  // Se mide al montar el párrafo (y al cambiar la parte, porque el componente
  // se vuelve a montar con una clave distinta) para saber si hace falta
  // ofrecer «Ver más».
  const measure = useCallback(
    (node: HTMLParagraphElement | null) => {
      if (!node || loading || expanded) return
      setCanExpand(node.scrollHeight > node.clientHeight + 1)
    },
    [loading, expanded]
  )

  if (!description && !loading) return null

  return (
    <div className="mt-3 rounded-2xl border border-line/80 bg-surface/40 p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
        Descripción
      </p>

      {loading ? (
        <div className="mt-2 space-y-1.5" aria-hidden="true">
          <div className="h-2.5 w-full animate-pulse rounded bg-surface-raised" />
          <div className="h-2.5 w-11/12 animate-pulse rounded bg-surface-raised" />
          <div className="h-2.5 w-4/5 animate-pulse rounded bg-surface-raised" />
        </div>
      ) : (
        <>
          <p
            ref={measure}
            className={`mt-1.5 whitespace-pre-line text-xs leading-relaxed text-ink-muted ${
              expanded ? '' : 'line-clamp-4'
            }`}
          >
            {description}
          </p>
          {canExpand && (
            <button
              type="button"
              onClick={() => setExpanded((current) => !current)}
              aria-expanded={expanded}
              className="mt-1.5 text-[11px] font-semibold text-brand-soft transition hover:text-brand-softer active:scale-95"
            >
              {expanded ? 'Ver menos' : 'Ver más'}
            </button>
          )}
        </>
      )}
    </div>
  )
}
