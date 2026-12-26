const VIDEO_ID = /^[\w-]{11}$/

const YOUTUBE_LINK_PATTERNS = [
  /(?:https?:\/\/)?(?:www\.|m\.)?youtu\.be\/([\w-]{11})(?![\w-])/gi,
  /(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^#\s&]*&)*v=|shorts\/|embed\/|live\/)([\w-]{11})(?![\w-])/gi
]

const EMOJI_GLOBAL = /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu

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

export function extractEmojiSignature(texts: Array<string | undefined>): string[] {
  const emojis = new Set<string>()
  for (const text of texts) {
    if (!text) continue
    for (const emoji of text.match(EMOJI_GLOBAL) ?? []) {
      const normalized = emoji.replace(/\uFE0F/g, '')
      if (normalized) emojis.add(normalized)
    }
  }
  return [...emojis]
}

export function hasSharedEmoji(
  signature: string[],
  texts: Array<string | undefined>
): boolean {
  if (signature.length === 0) return false
  const content = texts.filter(Boolean).join(' ')
  return signature.some((emoji) => content.includes(emoji))
}
