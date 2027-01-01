import type React from 'react'

interface SeriesRefreshNoticeProps {
  kind: 'ok' | 'info' | 'error'
  text: string
}

export const SeriesRefreshNotice: React.FC<SeriesRefreshNoticeProps> = ({ kind, text }) => (
  <p
    className={`rounded-2xl border px-3 py-2 text-[11px] leading-relaxed ${
      kind === 'error'
        ? 'border-brand/20 bg-brand/10 text-brand-softer'
        : kind === 'ok'
          ? 'border-success/20 bg-success/10 text-success-softer'
          : 'border-line-strong bg-canvas/60 text-ink-soft'
    }`}
  >
    {text}
  </p>
)
