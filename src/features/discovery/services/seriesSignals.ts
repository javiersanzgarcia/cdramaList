const VIDEO_ID = /^[\w-]{11}$/

const YOUTUBE_LINK_PATTERNS = [
  /(?:https?:\/\/)?(?:www\.|m\.)?youtu\.be\/([\w-]{11})(?![\w-])/gi,
  /(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^#\s&]*&)*v=|shorts\/|embed\/|live\/)([\w-]{11})(?![\w-])/gi
]

const SEASON_MARKER =
  /(?:^|[^\p{L}\p{N}])(?:season|temporada|temp)\s*#?\d{1,3}|第[0-9零〇一二两三四五六七八九十百千]+季/iu

export function extractVideoIdsFromText(text: string): string[] {
  const ids = new Set<string>()
  for (const pattern of YOUTUBE_LINK_PATTERNS) {
    pattern.lastIndex = 0
    for (const match of text.matchAll(pattern)) {
      const id = match[1]
      if (id && VIDEO_ID.test(id)) ids.add(id)
    }
  }
  return [...ids]
}

export function hasSeasonMarker(text: string): boolean {
  return SEASON_MARKER.test(text)
}
