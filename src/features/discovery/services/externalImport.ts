export function parseExternalLinks(value: string): string[] {
  return [
    ...new Set(
      value
        .split(/[\s,]+/)
        .map((link) => link.trim())
        .filter(Boolean)
    )
  ]
}
