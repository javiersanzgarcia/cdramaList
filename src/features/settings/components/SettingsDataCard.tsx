import type React from 'react'
import { useState } from 'react'
import * as Icon from '@/components/Icons'
import { BackupPassphraseDialog } from '@/features/settings/components/BackupPassphraseDialog'
import { isEncryptedBackup } from '@/features/sync/services/backupCrypto'
import { UI_LABELS } from '@/utils/constants'

interface SettingsDataCardProps {
  seriesCount: number
  watchedPartsCount: number
  favoriteCount: number
  syncEnabled: boolean
  onReset: () => void
  onExport: () => void | Promise<void>
  onExportEncrypted: (passphrase: string) => Promise<void>
  onImport: (file: File) => void
  onImportEncrypted: (file: File, passphrase: string) => Promise<void>
}

export const SettingsDataCard: React.FC<SettingsDataCardProps> = ({
  seriesCount,
  watchedPartsCount,
  favoriteCount,
  syncEnabled,
  onReset,
  onExport,
  onExportEncrypted,
  onImport,
  onImportEncrypted
}) => {
  const [passphraseMode, setPassphraseMode] = useState<'export' | 'import' | null>(null)
  const [busy, setBusy] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)

  function handleReset() {
    const confirmed = window.confirm(
      syncEnabled
        ? '¿Seguro que quieres borrar todas tus series y tu progreso? Si la sincronización automática está activa, también se borrarán en la nube.'
        : '¿Seguro que quieres borrar todas tus series y tu progreso? Esta acción no se puede deshacer.'
    )
    if (confirmed) onReset()
  }

  async function handleSubmitPassphrase(passphrase: string) {
    setBusy(true)
    try {
      if (passphraseMode === 'export') {
        await onExportEncrypted(passphrase)
      } else if (passphraseMode === 'import' && pendingFile) {
        await onImportEncrypted(pendingFile, passphrase)
      }
      setPassphraseMode(null)
      setPendingFile(null)
    } finally {
      setBusy(false)
    }
  }

  async function handleImportFile(file: File) {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (isEncryptedBackup(parsed)) {
        setPendingFile(file)
        setPassphraseMode('import')
      } else {
        onImport(file)
      }
    } catch (error) {
      console.warn('[cdramalist]', error)
      onImport(file)
    }
  }

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <h2 className="text-sm font-semibold text-ink-strong">Mis datos</h2>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
          <p className="text-2xl font-bold text-ink">{seriesCount}</p>
          <p className="mt-0.5 text-[11px] text-ink-subtle">Series</p>
        </div>
        <div className="rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
          <p className="text-2xl font-bold text-ink">{watchedPartsCount}</p>
          <p className="mt-0.5 text-[11px] text-ink-subtle">Partes vistas</p>
        </div>
        <div className="rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
          <p className="text-2xl font-bold text-ink">{favoriteCount}</p>
          <p className="mt-0.5 text-[11px] text-ink-subtle">{UI_LABELS.favorites}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void onExport()}
          className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99]"
        >
          <Icon.Download className="size-4" />
          Exportar
        </button>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99]">
          <Icon.Upload className="size-4" />
          Importar
          <input
            id="import-series-file"
            name="import-series-file"
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void handleImportFile(file)
              event.target.value = ''
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => setPassphraseMode('export')}
          className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-brand/40 hover:text-brand-soft active:scale-[0.99]"
        >
          <Icon.Key className="size-4" />
          Exportar cifrado
        </button>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-brand/40 hover:text-brand-soft active:scale-[0.99]">
          <Icon.Key className="size-4" />
          Importar cifrado
          <input
            id="import-encrypted-series-file"
            name="import-encrypted-series-file"
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) {
                setPendingFile(file)
                setPassphraseMode('import')
              }
              event.target.value = ''
            }}
          />
        </label>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-ink-faint">
        Exporta una copia antes de borrar los datos del navegador o cambiar de dispositivo.
      </p>

      <button
        type="button"
        onClick={handleReset}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3 text-sm font-semibold text-ink-muted transition hover:border-brand/40 hover:text-brand-soft active:scale-[0.99]"
      >
        <Icon.Trash className="size-4" />
        Borrar series y progreso
      </button>

      {passphraseMode && (
        <BackupPassphraseDialog
          mode={passphraseMode}
          busy={busy}
          onClose={() => {
            if (busy) return
            setPassphraseMode(null)
            setPendingFile(null)
          }}
          onSubmit={(passphrase) => void handleSubmitPassphrase(passphrase)}
        />
      )}
    </section>
  )
}
