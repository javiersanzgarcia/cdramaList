import { SettingsAboutCard } from '@/features/settings/components/SettingsAboutCard'
import { SettingsAccountCard } from '@/features/settings/components/SettingsAccountCard'
import { SettingsApiKeyCard } from '@/features/settings/components/SettingsApiKeyCard'
import { SettingsDataCard } from '@/features/settings/components/SettingsDataCard'
import { SettingsInstallCard } from '@/features/settings/components/SettingsInstallCard'
import { SettingsPartsCard } from '@/features/settings/components/SettingsPartsCard'
import { SettingsStatisticsCard } from '@/features/settings/components/SettingsStatisticsCard'
import { SettingsPlaybackCard } from '@/features/settings/components/SettingsPlaybackCard'
import { SettingsOfflineCard } from '@/features/settings/components/SettingsOfflineCard'
import { SettingsHistoryCard } from '@/features/settings/components/SettingsHistoryCard'
import { TopBar } from '@/components/TopBar'
import { t } from '@/i18n'

import type React from 'react'
import type { DriveSyncStatus, GoogleUser } from '@/features/sync/types'

interface SettingsViewProps {
  seriesCount: number
  watchedPartsCount: number
  favoriteCount: number
  canInstall: boolean
  googleUser: GoogleUser | null
  syncEnabled: boolean
  syncDirty: boolean
  syncStatus: DriveSyncStatus
  onInstall: () => void
  onReset: () => void
  onExport: () => void | Promise<void>
  onExportEncrypted: (passphrase: string) => Promise<void>
  onImport: (file: File) => void
  onImportEncrypted: (file: File, passphrase: string) => Promise<void>
  onUndoLastChange: () => Promise<boolean>
  onImportLinks: (text: string) => Promise<number>
  onOpenLibrary: () => void
  onExportData: () => void
  onOpenAccount: () => void
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  seriesCount,
  watchedPartsCount,
  favoriteCount,
  canInstall,
  googleUser,
  syncEnabled,
  syncDirty,
  syncStatus,
  onInstall,
  onReset,
  onExport,
  onExportEncrypted,
  onImport,
  onImportEncrypted,
  onUndoLastChange,
  onImportLinks,
  onOpenLibrary,
  onExportData,
  onOpenAccount
}) => {
  return (
    <>
      <TopBar
        eyebrow={t('settings.view.eyebrow')}
        title={t('settings.view.title')}
        canInstall={canInstall}
        onInstall={onInstall}
        user={googleUser}
        syncDirty={syncDirty}
        syncStatus={syncStatus}
        onOpenAccount={onOpenAccount}
      />

      <div className="space-y-4 px-4 pt-5">
        <SettingsAccountCard
          googleUser={googleUser}
          syncEnabled={syncEnabled}
          syncDirty={syncDirty}
          onOpenAccount={onOpenAccount}
        />

        <SettingsAboutCard />

        <SettingsApiKeyCard />

        <SettingsPlaybackCard />

        <SettingsOfflineCard onOpenLibrary={onOpenLibrary} onExportData={onExportData} />

        <SettingsStatisticsCard />

        <SettingsHistoryCard />

        <SettingsDataCard
          seriesCount={seriesCount}
          watchedPartsCount={watchedPartsCount}
          favoriteCount={favoriteCount}
          syncEnabled={syncEnabled}
          onReset={onReset}
          onExport={onExport}
          onExportEncrypted={onExportEncrypted}
          onImport={onImport}
          onImportEncrypted={onImportEncrypted}
          onUndoLastChange={onUndoLastChange}
          onImportLinks={onImportLinks}
        />

        <SettingsInstallCard canInstall={canInstall} onInstall={onInstall} />

        <SettingsPartsCard />

        <p className="pb-2 text-center text-xs text-ink-faint">
          CdramaList v{__APP_VERSION__} · Hecho con React, Vite, Zustand y Tailwind CSS
        </p>
      </div>
    </>
  )
}
