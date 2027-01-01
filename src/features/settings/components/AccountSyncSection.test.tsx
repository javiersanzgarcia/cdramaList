import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { AccountSyncSection } from '@/features/settings/components/AccountSyncSection'

import type { DriveSync } from '@/features/sync/types'

function makeDrive(overrides: Partial<DriveSync> = {}): DriveSync {
  return {
    configured: true,
    connected: true,
    auto: true,
    dirty: true,
    busy: false,
    status: 'synced',
    email: 'usuario@example.com',
    lastSyncedAt: null,
    lastCleanupAt: null,
    lastCleanupResult: null,
    message: null,
    conflict: {
      localSeries: 2,
      remoteSeries: 3,
      combinedSeries: 4,
      localTags: 1,
      remoteTags: 2,
      combinedTags: 3,
      localCollections: 1,
      remoteCollections: 2,
      combinedCollections: 3
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
    syncNow: vi.fn(),
    upload: vi.fn(),
    download: vi.fn(),
    resolveConflict: vi.fn(),
    setAuto: vi.fn(),
    ...overrides
  }
}

describe('AccountSyncSection', () => {
  it('muestra el resumen y permite elegir cada resolución', async () => {
    const user = userEvent.setup()
    const resolveConflict = vi.fn()
    render(
      <AccountSyncSection
        user={null}
        clientId="client-id"
        drive={makeDrive({ resolveConflict })}
      />
    )

    expect(screen.getByText('Conflicto')).toBeInTheDocument()
    expect(screen.getByText(/2 series · 1 etiquetas · 1 colecciones/)).toBeInTheDocument()
    expect(screen.getByText(/3 series · 2 etiquetas · 2 colecciones/)).toBeInTheDocument()
    expect(screen.getByText(/4 series · 3 etiquetas · 3 colecciones/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Combinar cambios' }))
    await user.click(screen.getByRole('button', { name: 'Mantener este dispositivo' }))
    await user.click(screen.getByRole('button', { name: 'Usar Google Drive' }))

    expect(resolveConflict).toHaveBeenNthCalledWith(1, 'merge')
    expect(resolveConflict).toHaveBeenNthCalledWith(2, 'local')
    expect(resolveConflict).toHaveBeenNthCalledWith(3, 'remote')
  })
})
