import type React from 'react'

export const SettingsAboutCard: React.FC = () => {
  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-center gap-3">
        <div className="grid size-12 place-items-center rounded-2xl bg-linear-to-br from-brand to-warning text-xl font-black text-ink-bright shadow-lg shadow-brand/25">
          C
        </div>
        <div>
          <p className="font-semibold">CdramaList</p>
          <p className="text-xs text-ink-subtle">Versión {__APP_VERSION__} · PWA</p>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">
        Encuentra todas las partes de tus historias de YouTube y continúa donde lo dejaste. Tus
        series y tu progreso se guardan en este dispositivo y, si conectas Google Drive,
        también en tu cuenta.
      </p>
    </section>
  )
}
