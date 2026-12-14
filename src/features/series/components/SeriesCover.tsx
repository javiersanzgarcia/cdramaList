import type React from 'react'
import { useEffect, useState } from 'react'
import { youtubeThumbnail } from '@/features/discovery/services/youtube'
import { partLabel } from '@/features/series/services/parts'
import type { Series } from '@/features/series/types'
import * as Icon from '@/components/Icons'

interface SeriesCoverProps {
  series: Series
  watched: number
  total: number
  onToggleFavorite: (id: string) => void
  onToggleSuperFavorite: (id: string) => void
  onSetThumbnail: (id: string, thumbnail: string) => void
}

export const SeriesCover: React.FC<SeriesCoverProps> = ({
  series,
  watched,
  total,
  onToggleFavorite,
  onToggleSuperFavorite,
  onSetThumbnail
}) => {
  const [coverPickerOpen, setCoverPickerOpen] = useState(false)
  const [coverOpen, setCoverOpen] = useState(false)
  const coverOptions = series.parts.map((part, index) => ({
    videoId: part.videoId,
    label: partLabel(part, index),
    thumbnail: part.thumbnail ?? youtubeThumbnail(part.videoId)
  }))

  const closeCover = () => {
    setCoverOpen(false)
    try {
      screen.orientation.unlock()
    } catch (error) {
      console.warn('[cdramalist]', error)
    }
  }

  const openCover = () => {
    setCoverOpen(true)
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>
    }
    void orientation.lock?.('landscape').catch((error: unknown) => {
      console.warn('[cdramalist]', error)
    })
  }

  useEffect(() => {
    if (!coverOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation()
        setCoverOpen(false)
        try {
          screen.orientation.unlock()
        } catch (error) {
          console.warn('[cdramalist]', error)
        }
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [coverOpen])

  return (
    <>
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-canvas shadow-lg shadow-overlay/40">
        {series.thumbnail && (
          <img
            src={series.thumbnail}
            alt=""
            onError={(event) => {
              event.currentTarget.style.display = 'none'
            }}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        <span className="absolute left-2.5 top-2.5 rounded-full bg-overlay/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-bright backdrop-blur">
          {watched}/{total} partes
        </span>

        <div className="absolute right-2.5 top-2.5 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(series.id)}
            aria-label={series.favorite ? 'Quitar de favoritas' : 'Añadir a favoritas'}
            aria-pressed={series.favorite}
            className={`grid size-9 place-items-center rounded-full backdrop-blur transition active:scale-90 ${
              series.favorite
                ? 'bg-brand text-ink-bright'
                : 'bg-overlay/50 text-ink-bright/80 hover:text-ink-bright'
            }`}
          >
            <Icon.Heart filled={series.favorite} className="size-4" />
          </button>

          {series.favorite && (
            <button
              type="button"
              onClick={() => onToggleSuperFavorite(series.id)}
              aria-label={
                series.superFavorite ? 'Quitar de superfavoritas' : 'Marcar como superfavorita'
              }
              aria-pressed={series.superFavorite}
              title={
                series.superFavorite
                  ? 'Superfavorita: se revisa siempre al actualizar favoritas'
                  : 'Marcar como superfavorita'
              }
              className={`grid size-9 place-items-center rounded-full backdrop-blur transition active:scale-90 ${
                series.superFavorite
                  ? 'bg-warning text-on-warning'
                  : 'bg-overlay/50 text-ink-bright/80 hover:text-ink-bright'
              }`}
            >
              <Icon.Star className="size-4" />
            </button>
          )}
        </div>
      </div>

      {series.superFavorite && (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-warning-soft">
          <Icon.Star className="size-3.5 shrink-0" />
          Superfavorita: se revisa siempre al actualizar favoritas.
        </p>
      )}

      {(coverOptions.length > 0 || series.thumbnail) && (
        <div className="mt-2 flex justify-end gap-2">
          {series.thumbnail && (
            <button
              type="button"
              onClick={openCover}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas/60 px-3 py-1.5 text-[11px] font-semibold text-ink-muted transition hover:border-line-strong hover:text-ink-bright active:scale-95"
            >
              <Icon.Expand className="size-3.5" />
              Ver portada
            </button>
          )}
          {coverOptions.length > 0 && (
            <button
              type="button"
              onClick={() => setCoverPickerOpen((open) => !open)}
              aria-expanded={coverPickerOpen}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas/60 px-3 py-1.5 text-[11px] font-semibold text-ink-muted transition hover:border-line-strong hover:text-ink-bright active:scale-95"
            >
              <Icon.Photo className="size-3.5" />
              {coverPickerOpen ? 'Ocultar portadas' : 'Cambiar portada'}
            </button>
          )}
        </div>
      )}

      {coverPickerOpen && (
        <div className="mt-3 rounded-2xl border border-line bg-canvas/60 p-2">
          <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
            Elige la portada
          </p>
          <ul className="grid max-h-56 grid-cols-3 gap-1.5 overflow-y-auto">
            {coverOptions.map((option) => {
              const active = option.thumbnail === series.thumbnail

              return (
                <li key={option.videoId}>
                  <button
                    type="button"
                    onClick={() => {
                      onSetThumbnail(series.id, option.thumbnail)
                      setCoverPickerOpen(false)
                    }}
                    aria-pressed={active}
                    aria-label={`Usar la portada de ${option.label}`}
                    className={`block w-full overflow-hidden rounded-xl border transition active:scale-[0.98] ${
                      active ? 'border-brand' : 'border-transparent hover:border-line-contrast'
                    }`}
                  >
                    <span className="relative block aspect-video bg-surface">
                      <img
                        src={option.thumbnail}
                        alt=""
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none'
                        }}
                        className="size-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 truncate bg-overlay/65 px-1.5 py-0.5 text-center text-[10px] font-semibold text-ink-bright">
                        {option.label}
                      </span>
                      {active && (
                        <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-brand text-ink-bright">
                          <Icon.Check className="size-3" />
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {coverOpen && series.thumbnail && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-overlay/90 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Portada de ${series.title}`}
        >
          <button
            type="button"
            onClick={closeCover}
            aria-label="Cerrar portada"
            className="absolute inset-0"
          />
          <button
            type="button"
            onClick={closeCover}
            aria-label="Cerrar"
            className="absolute right-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-surface/80 text-ink-bright backdrop-blur transition hover:bg-surface sm:right-4 sm:top-4"
          >
            <Icon.X className="size-5" />
          </button>
          <img
            src={series.thumbnail}
            alt={`Portada de ${series.title}`}
            className="cover-lightbox-media relative z-10 max-h-full w-full max-w-full rounded-none object-contain shadow-2xl sm:w-auto sm:rounded-xl"
          />
        </div>
      )}
    </>
  )
}
