import { DAY_MS } from '@/utils/constants'
import { t } from '@/i18n'

export const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3'

export const ENV_YOUTUBE_PROXY_URL = (import.meta.env.VITE_YOUTUBE_PROXY_URL ?? '').trim()

let youtubeProxyUrl = ENV_YOUTUBE_PROXY_URL

export function setYouTubeProxyUrl(url: string): void {
  youtubeProxyUrl = url.trim()
}

export function getYouTubeProxyUrl(): string {
  return youtubeProxyUrl
}
export const YOUTUBE_WEB_BASE = 'https://www.youtube.com'
export const YOUTUBE_CHANNEL_BASE = `${YOUTUBE_WEB_BASE}/channel`
export const YOUTUBE_THUMBNAIL_BASE = 'https://i.ytimg.com/vi'
export const YOUTUBE_OEMBED_URL = `${YOUTUBE_WEB_BASE}/oembed`
export const YOUTUBE_WATCH_URL = `${YOUTUBE_WEB_BASE}/watch?v=`
export const YOUTUBE_HOSTS = [
  'youtube.com',
  'youtu.be',
  'music.youtube.com',
  'youtube-nocookie.com'
] as const
export const YOUTUBE_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://api.codetabs.com/v1/proxy?quest='
] as const
export const YOUTUBE_SEARCH_LANGUAGE = t('app.locale')
/** Máximo de vídeos que acepta una consulta de la API de YouTube. */
export const YOUTUBE_MAX_VIDEOS_PER_REQUEST = 50
export const YOUTUBE_SEARCH_MAX_RESULTS = 50
export const YOUTUBE_PLAYLIST_PAGE_SIZE = 50
export const YOUTUBE_DELETED_VIDEO_TITLE = t('discovery.youtube.deleted_video_title')
export const YOUTUBE_PRIVATE_VIDEO_TITLE = t('discovery.youtube.private_video_title')
export const YOUTUBE_CHANNEL_FALLBACK = t('discovery.youtube.channel_fallback')
export const YOUTUBE_VIDEO_FALLBACK_TITLE = t('discovery.youtube.video_fallback_title')

export const YOUTUBE_REQUEST_TIMEOUT_MS = 20_000
/** Petición a través de un proxy CORS (más frágil, caduca antes). */
export const YOUTUBE_PROXY_TIMEOUT_MS = 8_000

export const MAX_TOTAL_CANDIDATES = 60
export const CANDIDATES_PER_PAGE = 12
export const MAX_SEMANTIC_CANDIDATES = 12
/**
 * Ventana de re-subidas recientes del canal que se clasifica semánticamente.
 * Debe cubrir varios días: los canales de resúmenes suben muchos vídeos al día
 * y una re-subida puede quedar decenas de posiciones por debajo de la última.
 */
export const MAX_RECENT_CHANNEL_CANDIDATES = 30
export const MAX_FINGERPRINT_CANDIDATES = 20
/**
 * Consultas globales independientes por actualización: título, alias, título
 * real de la descripción y títulos de las partes. Cada una cuesta 100 unidades
 * de cuota, así que se limita para no agotar la cuota diaria.
 */
export const MAX_GLOBAL_SEARCHES = 4
/** El canal ya aporta capítulos: dos búsquedas globales bastan para completar la revisión. */
export const MAX_GLOBAL_SEARCHES_WITH_CHANNEL = 2
/** Búsqueda profunda manual: amplía el escaneo de canal/lista solo bajo demanda. */
export const DEEP_MAX_GLOBAL_SEARCHES = 4
export const DEEP_CHANNEL_UPLOAD_LIMIT = 500
export const DEEP_PLAYLIST_LIMIT = 500
export const PLAYLIST_DETECTION_COOLDOWN_MS = 7 * 24 * 60 * 60_000
/**
 * Búsquedas globales por serie en el modo masivo de favoritas. 0 = solo escaneo
 * barato (playlist/canal), que ahorra cuota y suele bastar.
 */
export const FAVORITES_MAX_GLOBAL_SEARCHES = 0

export const SERIES_UPDATE_DESCRIPTION_OVERLAP = 0.65
export const SERIES_UPDATE_TITLE_OVERLAP = 0.45
export const SERIES_UPDATE_TITLE_OVERLAP_SAME_CHANNEL = 0.3
export const SERIES_UPDATE_TITLE_SHARED_SAME_CHANNEL = 4
export const SERIES_UPDATE_LEARNING_BONUS_MIN = 4
/** Máximo de vídeos conocidos cuyo comentario principal se revisa en una pasada. */
export const MAX_COMMENT_SEED_VIDEOS = 2
export const MAX_COMMENT_LINKED_CANDIDATES = 5
export const SERIES_UPDATE_COMMENT_BONUS = 25
export const SERIES_UPDATE_SIGNATURE_BONUS = 8
export const SERIES_UPDATE_DESCRIPTION_MATCH_BONUS = 12
export const SERIES_UPDATE_DESCRIPTION_RELEVANT_BONUS = 6
export const SERIES_UPDATE_FINGERPRINT_TITLE_PARTS = 8
export const SERIES_UPDATE_SEMANTIC_MIN_SIMILARITY = 0.3
export const SERIES_UPDATE_SEMANTIC_MIN_SCORE = 30
export const SERIES_UPDATE_SEMANTIC_SCORE_WEIGHT = 35
/** Longitud máxima del detalle de error que se muestra en un aviso. */
export const SERIES_UPDATE_MAX_ERROR_LENGTH = 240

export const MAX_SEARCH_TERMS = 14
export const MAX_SEARCH_QUERY_LENGTH = 500

export const CANDIDATE_SCORE_OVERLAP_WEIGHT = 55
export const CANDIDATE_SCORE_SHARED_WEIGHT = 20
export const CANDIDATE_SCORE_PART_NUMBER = 12
export const CANDIDATE_SCORE_FINAL = 5
export const CANDIDATE_SCORE_SAME_CHANNEL = 8
export const CANDIDATE_SCORE_SIMILARITY_BONUS = 8
export const CANDIDATE_SCORE_DURATION_BONUS = 6
export const CANDIDATE_SCORE_SEQUENCE_BONUS = 8
export const CANDIDATE_SCORE_GAP_BONUS = 4
export const CANDIDATE_SCORE_DUPLICATE_NUMBER_PENALTY = 8
export const CANDIDATE_SCORE_RECENT_BONUS = 3
export const CANDIDATE_SCORE_PLAYLIST_BONUS = 10

/** Caché de sesión: caduca antes en listas de reproducción, que cambian cada día. */
export const YOUTUBE_CACHE_TTL_COMMENTS_MS = 30 * 60_000
export const YOUTUBE_CACHE_TTL_VIDEOS_MS = 10 * 60_000
export const YOUTUBE_CACHE_TTL_CHANNELS_MS = 30 * 60_000
export const YOUTUBE_CACHE_TTL_CHANNEL_SECTIONS_MS = 30 * 60_000
export const YOUTUBE_CACHE_TTL_PLAYLIST_ITEMS_MS = 5 * 60_000
export const YOUTUBE_CACHE_TTL_PLAYLISTS_MS = 30 * 60_000

export const YOUTUBE_DAILY_QUOTA = 10_000
export const YOUTUBE_FAVORITES_QUOTA_STOP = 8_000
export const YOUTUBE_FAVORITES_SUPER_QUOTA_STOP = 9_999

export const MAX_PLAYLIST_ITEMS = 200

export const RAE_API_BASE = 'https://rae-api.com/api/words'
export const SYNONYM_CACHE_TTL = 60 * DAY_MS
export const SYNONYM_NOT_FOUND_TTL = 7 * DAY_MS
export const SYNONYM_REQUEST_TIMEOUT_MS = 2_000
/** Tiempo que se deja de consultar la API tras un 429 o una caída total. */
export const SYNONYM_BLOCK_DURATION_MS = 60_000
export const SYNONYM_MAX_WORDS = 4
export const SYNONYM_MAX_PER_WORD = 8
export const SYNONYM_MAX_PER_SENSE = 3
export const SYNONYM_MAX_QUERY_VARIANTS = 2
export const SYNONYM_MAX_QUERY_LENGTH = 300

export const SEMANTIC_REQUEST_TIMEOUT_MS = 60_000
/** Texto máximo por entrada: menos neurons por petición sin perder las pistas clave. */
export const SEMANTIC_MAX_TEXT_LENGTH = 900
/**
 * El Worker acepta como máximo 25 entradas por petición, pero con lotes
 * pequeños responde mucho antes. Se envían varios lotes en paralelo para
 * cubrir una ventana amplia de re-subidas sin alargar la actualización.
 */
export const SEMANTIC_MAX_ENTRIES_PER_REQUEST = 10
export const SEMANTIC_MAX_TAG_LENGTH = 40
export const SEMANTIC_MIN_TAG_LENGTH = 2
export const SEMANTIC_MAX_TAGS = 8
export const SEMANTIC_MIN_SHARED_TAGS = 2
/** Reintento ante 429/503. */
export const SEMANTIC_RETRY_MAX_DELAY_MS = 5_000
export const SEMANTIC_RETRY_DEFAULT_DELAY_MS = 1_000
export const SEMANTIC_MAX_ERROR_LENGTH = 240
