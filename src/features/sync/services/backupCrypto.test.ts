import { describe, expect, it } from 'vitest'

import {
  decryptBackup,
  encryptBackup,
  isEncryptedBackup
} from '@/features/sync/services/backupCrypto'
import { BACKUP_KDF_ITERATIONS } from '@/features/sync/services/constants'

describe('backupCrypto', () => {
  it('cifra y descifra una copia con la contraseña correcta', async () => {
    const text = JSON.stringify({ series: [1, 2, 3], tags: ['a'] })
    const encrypted = await encryptBackup(text, 'correcta')
    const parsed: unknown = JSON.parse(encrypted)

    expect(isEncryptedBackup(parsed)).toBe(true)
    expect(encrypted).not.toContain('series')
    await expect(decryptBackup(encrypted, 'correcta')).resolves.toBe(text)
  })

  it('rechaza una contraseña incorrecta', async () => {
    const encrypted = await encryptBackup('copia', 'correcta')
    await expect(decryptBackup(encrypted, 'incorrecta')).rejects.toThrow()
  })

  it('rechaza formatos no cifrados o incompatibles', async () => {
    expect(isEncryptedBackup({ series: [] })).toBe(false)
    await expect(decryptBackup('{"series":[]}', 'clave')).rejects.toThrow(
      'Formato cifrado no reconocido'
    )

    const encrypted: unknown = JSON.parse(await encryptBackup('copia', 'clave'))
    if (!isEncryptedBackup(encrypted)) throw new Error('Formato no reconocido')
    await expect(
      decryptBackup(
        JSON.stringify({ ...encrypted, iterations: BACKUP_KDF_ITERATIONS + 1 }),
        'clave'
      )
    ).rejects.toThrow('Formato cifrado no compatible')
  })
})
