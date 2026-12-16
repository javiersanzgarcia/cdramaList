import type React from 'react'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import * as Icon from '@/components/Icons'

interface SettingsOfflineCardProps {
  onOpenLibrary: () => void
  onExportData: () => void
}

export const SettingsOfflineCard: React.FC<SettingsOfflineCardProps> = ({
  onOpenLibrary,
  onExportData
}) => {
  const online = useOnlineStatus()

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-start gap-3">
        <div
          className={`grid size-10 shrink-0 place-items-center rounded-2xl ${
            online ? 'bg-success/10 text-success-soft' : 'bg-warning/10 text-warning-soft'
          }`}
        >
          <Icon.Cloud className="size-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ink-strong">
            {online ? 'Conexión disponible' : 'Modo sin conexión'}
          </h2>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-subtle">
            {online
              ? 'La app puede consultar YouTube y sincronizar Google Drive.'
              : 'Puedes consultar tu biblioteca y exportar una copia. YouTube y Drive requieren conexión.'}
          </p>
        </div>
      </div>
      {!online && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenLibrary}
            className="rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-soft"
          >
            Abrir biblioteca
          </button>
          <button
            type="button"
            onClick={onExportData}
            className="rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-soft"
          >
            Exportar datos
          </button>
        </div>
      )}
    </section>
  )
}
