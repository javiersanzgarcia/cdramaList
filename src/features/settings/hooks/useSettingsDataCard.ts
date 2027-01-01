import { useEffect, useState } from 'react'

import { isEncryptedBackup } from '@/features/sync/services/backupCrypto'
import {
  getLastLocalSnapshot,
  type LocalSnapshot
} from '@/features/sync/services/localSnapshot'
import { t } from '@/i18n'

type PassphraseMode = 'export' | 'import' | null

interface UseSettingsDataCardOptions {
  syncEnabled: boolean
  onReset: () => void | Promise<void>
  onExportEncrypted: (passphrase: string) => Promise<void>
  onImport: (file: File) => void | Promise<void>
  onImportEncrypted: (file: File, passphrase: string) => Promise<void>
  onUndoLastChange: () => Promise<boolean>
  onImportLinks: (text: string) => Promise<number>
}

interface UseSettingsDataCardResult {
  passphraseMode: PassphraseMode
  busy: boolean
  lastSnapshot: LocalSnapshot | null
  linksOpen: boolean
  linksText: string
  setLinksText: (value: string) => void
  toggleLinks: () => void
  openExportPassphrase: () => void
  openImportPassphrase: (file: File) => void
  closePassphrase: () => void
  handleReset: () => Promise<void>
  handleUndo: () => Promise<void>
  handleImportFile: (file: File) => Promise<void>
  handleImportLinks: () => Promise<void>
  handleSubmitPassphrase: (passphrase: string) => Promise<void>
}

export function useSettingsDataCard({
  syncEnabled,
  onReset,
  onExportEncrypted,
  onImport,
  onImportEncrypted,
  onUndoLastChange,
  onImportLinks
}: UseSettingsDataCardOptions): UseSettingsDataCardResult {
  const [passphraseMode, setPassphraseMode] = useState<PassphraseMode>(null)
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

  function toggleLinks() {
    setLinksOpen((current) => !current)
  }

  function openExportPassphrase() {
    setPassphraseMode('export')
  }

  function openImportPassphrase(file: File) {
    setPendingFile(file)
    setPassphraseMode('import')
  }

  function closePassphrase() {
    if (busy) return
    setPassphraseMode(null)
    setPendingFile(null)
  }

  return {
    passphraseMode,
    busy,
    lastSnapshot,
    linksOpen,
    linksText,
    setLinksText,
    toggleLinks,
    openExportPassphrase,
    openImportPassphrase,
    closePassphrase,
    handleReset,
    handleUndo,
    handleImportFile,
    handleImportLinks,
    handleSubmitPassphrase
  }
}
