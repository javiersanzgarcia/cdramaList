import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface SettingsDataFileActionsProps {
  onExport: () => void
  onImportFile: (file: File) => void
  onExportEncrypted: () => void
  onImportEncryptedFile: (file: File) => void
}

export const SettingsDataFileActions: React.FC<SettingsDataFileActionsProps> = ({
  onExport,
  onImportFile,
  onExportEncrypted,
  onImportEncryptedFile
}) => (
  <div className="mt-3 grid grid-cols-2 gap-2">
    <button
      type="button"
      onClick={onExport}
      className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99]"
    >
      <Icon.Download className="size-4" />
      {t('settings.data.export')}
    </button>
    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99]">
      <Icon.Upload className="size-4" />
      {t('settings.data.import')}
      <input
        id="import-series-file"
        name="import-series-file"
        type="file"
        accept="application/json,.json"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onImportFile(file)
          event.target.value = ''
        }}
      />
    </label>
    <button
      type="button"
      onClick={onExportEncrypted}
      className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-brand/40 hover:text-brand-soft active:scale-[0.99]"
    >
      <Icon.Key className="size-4" />
      {t('settings.data.export_encrypted')}
    </button>
    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-brand/40 hover:text-brand-soft active:scale-[0.99]">
      <Icon.Key className="size-4" />
      {t('settings.data.import_encrypted')}
      <input
        id="import-encrypted-series-file"
        name="import-encrypted-series-file"
        type="file"
        accept="application/json,.json"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onImportEncryptedFile(file)
          event.target.value = ''
        }}
      />
    </label>
  </div>
)
