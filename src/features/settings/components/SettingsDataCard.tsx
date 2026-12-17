import type React from 'react'
import { useEffect, useState } from 'react'
import * as Icon from '@/components/Icons'
import { BackupPassphraseDialog } from '@/features/settings/components/BackupPassphraseDialog'
import { isEncryptedBackup } from '@/features/sync/services/backupCrypto'
import {
  getLastLocalSnapshot,
  type LocalSnapshot
} from '@/features/sync/services/localSnapshot'
import { UI_LABELS } from '@/utils/constants'
import { exportDiagnosticLog } from '@/features/diagnostics/services/diagnostics'
import { t } from '@/i18n'

interface SettingsDataCardProps {
  seriesCount: number
  watchedPartsCount: number
  favoriteCount: number
  syncEnabled: boolean
  onReset: () => void | Promise<void>
  onExport: () => void | Promise<void>
  onExportEncrypted: (passphrase: string) => Promise<void>
  onImport: (file: File) => void | Promise<void>
  onImportEncrypted: (file: File, passphrase: string) => Promise<void>
  onUndoLastChange: () => Promise<boolean>
  onImportLinks: (text: string) => Promise<number>
}

function snapshotLabel(label: LocalSnapshot['label']): string {
  if (label === 'import') return t('settings.data.snapshot_label.import')
  if (label === 'restore') return t('settings.data.snapshot_label.restore')
  return t('settings.data.snapshot_label.reset')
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
  onImportEncrypted,
  onUndoLastChange,
  onImportLinks
}) => {
  const [passphraseMode, setPassphraseMode] = useState<'export' | 'import' | null>(null)
  const [busy, setBusy] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [lastSnapshot, setLastSnapshot] = useState<LocalSnapshot | null>(null)
  const [linksOpen, setLinksOpen] = useState(false)
  const [linksText, setLinksText] = useState('')

  async function refreshSnapshot() {
    try {
      setLastSnapshot(await getLastLocalSnapshot())
    } catch (cause) {
      console.warn('[cdramalist]', cause)
    }
  }

  useEffect(() => {
    getLastLocalSnapshot()
      .then(setLastSnapshot)
      .catch((cause) => {
        console.warn('[cdramalist]', cause)
      })
  }, [])

  async function handleReset() {
    const confirmed = window.confirm(
      syncEnabled
        ? t('settings.data.reset_confirm_with_sync')
        : t('settings.data.reset_confirm')
    )
    if (!confirmed) return
    await onReset()
    await refreshSnapshot()
  }

  async function handleUndo() {
    const confirmed = window.confirm(t('settings.data.undo_confirm'))
    if (!confirmed) return
    setBusy(true)
    try {
      const restored = await onUndoLastChange()
      if (!restored) window.alert(t('settings.data.undo_no_snapshot'))
      await refreshSnapshot()
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmitPassphrase(passphrase: string) {
    setBusy(true)
    try {
      if (passphraseMode === 'export') {
        await onExportEncrypted(passphrase)
      } else if (passphraseMode === 'import' && pendingFile) {
        await onImportEncrypted(pendingFile, passphrase)
        await refreshSnapshot()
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
        await onImport(file)
        await refreshSnapshot()
      }
    } catch (error) {
      console.warn('[cdramalist]', error)
      onImport(file)
    }
  }

  async function handleImportLinks() {
    setBusy(true)
    try {
      const imported = await onImportLinks(linksText)
      window.alert(
        `${imported} ${imported === 1 ? 'enlace importado' : 'enlaces importados'}.`
      )
      setLinksOpen(false)
      setLinksText('')
    } catch (error) {
      console.warn('[cdramalist]', error)
      window.alert(
        error instanceof Error ? error.message : t('settings.data.links_import_error')
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <h2 className="text-sm font-semibold text-ink-strong">{t('settings.data.title')}</h2>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
          <p className="text-2xl font-bold text-ink">{seriesCount}</p>
          <p className="mt-0.5 text-[11px] text-ink-subtle">
            {t('settings.data.stat_series')}
          </p>
        </div>
        <div className="rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
          <p className="text-2xl font-bold text-ink">{watchedPartsCount}</p>
          <p className="mt-0.5 text-[11px] text-ink-subtle">
            {t('settings.data.stat_parts_watched')}
          </p>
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
        {t('settings.data.export_tip')}
      </p>

      <button
        type="button"
        onClick={() => setLinksOpen((current) => !current)}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-2.5 text-xs font-semibold text-ink-soft"
      >
        <Icon.LinkIcon className="size-4" />
        {t('settings.data.import_links')}
      </button>

      {linksOpen && (
        <div className="mt-3 rounded-2xl border border-line bg-canvas/60 p-3">
          <label className="text-[11px] font-medium text-ink-muted">
            {t('settings.data.links_label')}
            <textarea
              value={linksText}
              onChange={(event) => setLinksText(event.target.value)}
              placeholder={
                'https://youtube.com/watch?v=...\nhttps://youtube.com/playlist?list=...'
              }
              rows={4}
              className="mt-1 w-full resize-y rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
            />
          </label>
          <button
            type="button"
            onClick={() => void handleImportLinks()}
            disabled={busy || !linksText.trim()}
            className="mt-2 w-full rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-ink-bright disabled:opacity-40"
          >
            {busy ? t('settings.data.importing') : t('settings.data.import_links')}
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={exportDiagnosticLog}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99]"
      >
        <Icon.Info className="size-4" />
        {t('settings.data.export_diagnostics')}
      </button>

      <button
        type="button"
        onClick={() => void handleReset()}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3 text-sm font-semibold text-ink-muted transition hover:border-brand/40 hover:text-brand-soft active:scale-[0.99]"
      >
        <Icon.Trash className="size-4" />
        {t('settings.data.reset_button')}
      </button>

      {lastSnapshot && (
        <div className="mt-3 rounded-2xl border border-brand/20 bg-brand/5 p-3">
          <p className="text-[11px] leading-relaxed text-ink-muted">
            Copia local guardada antes de la última {snapshotLabel(lastSnapshot.label)} (
            {new Date(lastSnapshot.createdAt).toLocaleString('es-ES', {
              dateStyle: 'short',
              timeStyle: 'short'
            })}
            ).
          </p>
          <button
            type="button"
            onClick={() => void handleUndo()}
            disabled={busy}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand/15 px-4 py-2.5 text-xs font-semibold text-brand-softer transition hover:bg-brand/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Icon.RotateCcw className="size-4" />
            Deshacer última {snapshotLabel(lastSnapshot.label)}
          </button>
        </div>
      )}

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
