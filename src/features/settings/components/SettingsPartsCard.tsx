import type React from 'react'
import * as Icon from '@/shared/components/Icons'

export const SettingsPartsCard: React.FC = () => {
  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-surface-raised/80 text-ink-muted">
          <Icon.Info className="size-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ink-strong">Sobre las partes</h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
            La detección automática busca en el canal y reconoce títulos como «Parte 2», «P2»,
            «2/5», «Capítulo 2» o «Final». Si un canal no numera las partes, puedes añadirlas a
            mano desde la serie.
          </p>
        </div>
      </div>
    </section>
  )
}
