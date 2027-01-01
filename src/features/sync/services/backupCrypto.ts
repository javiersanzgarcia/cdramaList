import { t } from '@/i18n'
import {
  BACKUP_KDF_ITERATIONS,
  ENCRYPTED_BACKUP_FORMAT,
  ENCRYPTED_BACKUP_VERSION
} from '@/features/sync/services/constants'

import type { EncryptedBackup } from '@/features/sync/types'

function toBase64(bytes: Uint8Array<ArrayBufferLike>): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function encode(value: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(value)
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

async function deriveKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>
): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', encode(passphrase), 'PBKDF2', false, [
    'deriveKey'
  ])

  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: BACKUP_KDF_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

export function isEncryptedBackup(value: unknown): value is EncryptedBackup {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<EncryptedBackup>
  return (
    item.format === ENCRYPTED_BACKUP_FORMAT &&
    item.version === ENCRYPTED_BACKUP_VERSION &&
    typeof item.salt === 'string' &&
    typeof item.iv === 'string' &&
    typeof item.ciphertext === 'string'
  )
}

export async function encryptBackup(text: string, passphrase: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(passphrase, salt)
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encode(text))

  const backup: EncryptedBackup = {
    format: ENCRYPTED_BACKUP_FORMAT,
    version: ENCRYPTED_BACKUP_VERSION,
    kdf: 'PBKDF2-SHA256',
    iterations: BACKUP_KDF_ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext))
  }
  return JSON.stringify(backup, null, 2)
}

export async function decryptBackup(text: string, passphrase: string): Promise<string> {
  const parsed: unknown = JSON.parse(text)
  if (!isEncryptedBackup(parsed)) throw new Error(t('sync.backup.format_unrecognized'))
  if (parsed.kdf !== 'PBKDF2-SHA256' || parsed.iterations !== BACKUP_KDF_ITERATIONS) {
    throw new Error(t('sync.backup.format_incompatible'))
  }

  const key = await deriveKey(passphrase, fromBase64(parsed.salt))
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(parsed.iv) },
    key,
    fromBase64(parsed.ciphertext)
  )
  return new TextDecoder().decode(plaintext)
}
