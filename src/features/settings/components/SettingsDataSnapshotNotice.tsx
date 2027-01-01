import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { LocalSnapshot } from '@/features/sync/services/localSnapshot'

interface SettingsDataSnapshotNoticeProps {
  snapshot: LocalSnapshot
  busy: boolean
  onUndo: () => void
}

function snapshotLabel(label: LocalSnapshot['label']): string {
  if (label === 'import') return t('settings.data.snapshot_label.import')
  if (label === 'restore') return t('settings.data.snapshot_label.restore')
  return t('settings.data.snapshot_label.reset')
}

export const SettingsDataSnapshotNotice: React.FC<SettingsDataSnapshotNoticeProps> = ({
  snapshot,
  busy,
  onUndo
}) => (
  <div className="mt-3 rounded-2xl border border-brand/20 bg-brand/5 p-3">
    <p className="text-[11px] leading-relaxed text-ink-muted">
      Copia local guardada antes de la última {snapshotLabel(snapshot.label)} (
      {new Date(snapshot.createdAt).toLocaleString('es-ES', {
        dateStyle: 'short',
        timeStyle: 'short'
      })}
      ).
    </p>
    <button
      type="button"
      onClick={onUndo}
      disabled={busy}
      className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand/15 px-4 py-2.5 text-xs font-semibold text-brand-softer transition hover:bg-brand/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Icon.RotateCcw className="size-4" />
      Deshacer última {snapshotLabel(snapshot.label)}
    </button>
  </div>
)
