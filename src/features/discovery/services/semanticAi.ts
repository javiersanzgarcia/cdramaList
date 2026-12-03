import type { SemanticFingerprint, SeriesOriginCountry } from '@/features/series/types'
import { normalizeOriginCountry } from '@/features/series/services/origin'
import type { FingerprintInput } from '@/features/discovery/types'
import {
  SEMANTIC_MAX_ENTRIES_PER_REQUEST,
  SEMANTIC_MAX_ERROR_LENGTH,
  SEMANTIC_MAX_TAGS,
  SEMANTIC_MAX_TAG_LENGTH,
  SEMANTIC_MAX_TEXT_LENGTH,
  SEMANTIC_MIN_SHARED_TAGS,
  SEMANTIC_MIN_TAG_LENGTH,
  SEMANTIC_REQUEST_TIMEOUT_MS,
  SEMANTIC_RETRY_DEFAULT_DELAY_MS,
  SEMANTIC_RETRY_MAX_DELAY_MS
} from '@/features/discovery/services/constants'

interface SemanticResponse {
  items?: unknown
  error?: unknown
}

/** Resultado del análisis semántico de una entrada: etiquetas y país inferido. */
export interface SemanticAnalysis {
  /** Ausente cuando la petición pidió solo el país (`originOnly`). */
  fingerprint?: SemanticFingerprint
  originCountry?: SeriesOriginCountry
}

const FINGERPRINT_CATEGORIES: Array<keyof SemanticFingerprint> = [
  'genres',
  'tropes',
  'roles',
  'settings',
  'plotElements'
]

function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  return [
    ...new Set(
      value
        .filter((tag): tag is string => typeof tag === 'string')
        .map((tag) =>
          tag
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '')
            .slice(0, SEMANTIC_MAX_TAG_LENGTH)
        )
        .filter((tag) => tag.length >= SEMANTIC_MIN_TAG_LENGTH)
    )
  ].slice(0, SEMANTIC_MAX_TAGS)
}

export function normalizeSemanticFingerprint(value: unknown): SemanticFingerprint | undefined {
  if (!value || typeof value !== 'object') return undefined

  const record = value as Record<string, unknown>
  const fingerprint = Object.fromEntries(
    FINGERPRINT_CATEGORIES.map((category) => [category, normalizeTags(record[category])])
  ) as unknown as SemanticFingerprint

  const valid = FINGERPRINT_CATEGORIES.some((category) => Array.isArray(record[category]))

  return valid ? fingerprint : undefined
}

function retryDelay(response: Response): number {
  const retryAfter = Number(response.headers.get('Retry-After'))
  return Number.isFinite(retryAfter) && retryAfter >= 0
    ? Math.min(retryAfter * 1000, SEMANTIC_RETRY_MAX_DELAY_MS)
    : SEMANTIC_RETRY_DEFAULT_DELAY_MS
}

function errorMessage(body: SemanticResponse, status: number): string {
  if (typeof body.error === 'string' && body.error.trim()) {
    return body.error.trim().slice(0, SEMANTIC_MAX_ERROR_LENGTH)
  }
  return `El servicio semántico respondió con código ${status}.`
}

async function requestFingerprints(
  endpoint: string,
  entries: FingerprintInput[],
  timeoutMs: number
): Promise<{ response: Response; body: SemanticResponse }> {
  const controller = new AbortController()
  let timedOut = false
  const timeout = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entries: entries.map((entry) => ({
          id: entry.id,
          text: entry.text.slice(0, SEMANTIC_MAX_TEXT_LENGTH),
          ...(entry.originOnly ? { originOnly: true } : {})
        }))
      }),
      signal: controller.signal
    })
    const body = (await response.json().catch(() => ({}))) as SemanticResponse
    return { response, body }
  } catch (cause) {
    if (timedOut) {
      throw new Error(
        `El servicio semántico agotó el tiempo máximo de respuesta de ${SEMANTIC_REQUEST_TIMEOUT_MS / 1000} segundos.`
      )
    }
    throw cause
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Pide al Worker de Cloudflare los fingerprints semánticos de una lista de
 * textos. El Worker enlaza Workers AI, así que la PWA nunca incluye una clave
 * de proveedor: solo conoce la URL pública del endpoint.
 *
 * Si hay más entradas de las que admite una petición, se envían en varios
 * lotes. Un lote que falle no invalida los fingerprints ya obtenidos: la
 * búsqueda léxica y los candidatos del resto de lotes siguen funcionando.
 */
export async function analyzeSemanticEntries(
  endpoint: string,
  entries: FingerprintInput[]
): Promise<Map<string, SemanticAnalysis>> {
  const url = endpoint.trim()
  if (!url || entries.length === 0) return new Map()

  const deadline = Date.now() + SEMANTIC_REQUEST_TIMEOUT_MS
  const chunks: FingerprintInput[][] = []
  for (let index = 0; index < entries.length; index += SEMANTIC_MAX_ENTRIES_PER_REQUEST) {
    chunks.push(entries.slice(index, index + SEMANTIC_MAX_ENTRIES_PER_REQUEST))
  }

  const settled = await Promise.allSettled(
    chunks.map((chunk) => requestFingerprintChunk(url, chunk, deadline))
  )

  const results = new Map<string, SemanticAnalysis>()
  let firstError: unknown
  for (const outcome of settled) {
    if (outcome.status === 'rejected') {
      firstError ??= outcome.reason
      continue
    }
    for (const [id, fingerprint] of outcome.value) {
      results.set(id, fingerprint)
    }
  }

  if (results.size === 0) {
    throw firstError instanceof Error
      ? firstError
      : new Error('El servicio semántico no devolvió fingerprints válidos.')
  }

  return results
}

/** Solo las etiquetas, para quien no necesite el país inferido. */
export async function generateSemanticFingerprints(
  endpoint: string,
  entries: FingerprintInput[]
): Promise<Map<string, SemanticFingerprint>> {
  const analyses = await analyzeSemanticEntries(endpoint, entries)
  return new Map(
    [...analyses]
      .filter(
        (entry): entry is [string, SemanticAnalysis & { fingerprint: SemanticFingerprint }] =>
          Boolean(entry[1].fingerprint)
      )
      .map(([id, analysis]) => [id, analysis.fingerprint])
  )
}

async function requestFingerprintChunk(
  url: string,
  entries: FingerprintInput[],
  deadline: number
): Promise<Map<string, SemanticAnalysis>> {
  const request = () => requestFingerprints(url, entries, Math.max(1, deadline - Date.now()))

  let result = await request()
  if (result.response.status === 429 || result.response.status === 503) {
    const waitMs = Math.min(retryDelay(result.response), Math.max(0, deadline - Date.now()))
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs))
    }
    if (Date.now() >= deadline) {
      throw new Error(
        `El servicio semántico agotó el tiempo máximo de respuesta de ${SEMANTIC_REQUEST_TIMEOUT_MS / 1000} segundos.`
      )
    }
    result = await request()
  }

  const { response, body } = result
  if (!response.ok) {
    throw new Error(errorMessage(body, response.status))
  }

  if (!Array.isArray(body.items)) {
    throw new Error('El servicio semántico devolvió un formato no válido.')
  }

  const originOnlyIds = new Set(
    entries.filter((entry) => entry.originOnly).map((entry) => entry.id)
  )
  const results = new Map<string, SemanticAnalysis>()
  for (const item of body.items) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    if (typeof record.id !== 'string') continue

    const fingerprint = normalizeSemanticFingerprint(record.fingerprint)
    const originCountry = normalizeOriginCountry(record.originCountry)
    // En modo `originOnly` el Worker no devuelve etiquetas: basta el país.
    const valid = originOnlyIds.has(record.id)
      ? originCountry !== undefined
      : Boolean(fingerprint)
    if (valid) results.set(record.id, { fingerprint, originCountry })
  }

  if (results.size === 0) {
    throw new Error('El servicio semántico no devolvió fingerprints válidos.')
  }

  return results
}

export function semanticSimilarity(
  first?: SemanticFingerprint,
  second?: SemanticFingerprint
): number {
  if (!first || !second) return 0

  let shared = 0
  let union = 0

  for (const category of FINGERPRINT_CATEGORIES) {
    const firstTags = new Set(first[category])
    const secondTags = new Set(second[category])

    for (const tag of firstTags) {
      if (secondTags.has(tag)) shared += 1
      union += 1
    }
    for (const tag of secondTags) {
      if (!firstTags.has(tag)) union += 1
    }
  }

  return shared >= SEMANTIC_MIN_SHARED_TAGS && union > 0 ? shared / union : 0
}
