import type React from 'react'
import { useAppStore } from '@/store/appStore'
import * as Icon from '@/components/Icons'

const ACTION_LABELS = {
  created: 'Serie creada',
  added: 'Partes añadidas',
  progress: 'Progreso actualizado',
  moved: 'Partes reordenadas',
  removed: 'Partes eliminadas'
} as const

export const SettingsHistoryCard: React.FC = () => {
  const history = useAppStore((state) => state.history)

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-2xl bg-brand/10 text-brand-soft">
          <Icon.Clock className="size-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ink-strong">Historial reciente</h2>
          <p className="text-[11px] text-ink-subtle">Últimos cambios guardados en este dispositivo.</p>
        </div>
      </div>

      {history.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-canvas/60 p-3 text-[11px] text-ink-muted">
          Todavía no hay cambios registrados.
        </p>
      ) : (
        <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
          {history.slice(0, 20).map((entry) => (
            <li key={entry.id} className="rounded-2xl bg-canvas/60 p-3">
              <p className="text-[11px] font-semibold text-ink-soft">
                {ACTION_LABELS[entry.action]} · {entry.seriesTitle}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">{entry.detail}</p>
              <p className="mt-1 text-[10px] text-ink-faint">
                {new Date(entry.createdAt).toLocaleString('es-ES', {
                  dateStyle: 'short',
                  timeStyle: 'short'
                })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
