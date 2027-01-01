import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface PlayerHeaderProps {
  title: string
  partLabel: string
  channelTitle: string
  watchUrl: string
  onClose: () => void
}

export const PlayerHeader: React.FC<PlayerHeaderProps> = ({
  title,
  partLabel,
  channelTitle,
  watchUrl,
  onClose
}) => {
  return (
    <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-line-soft bg-canvas/95 px-3 pb-2.5 pt-[calc(env(safe-area-inset-top)+0.6rem)] backdrop-blur-xl">
      <button
        type="button"
        onClick={onClose}
        aria-label={t('playback.header.close_aria')}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-surface text-ink-soft transition hover:text-ink-bright active:scale-90"
      >
        <Icon.ChevronLeft className="size-5" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold text-ink">{title}</p>
        <p className="truncate text-[11px] text-ink-subtle">
          {partLabel} · {channelTitle}
        </p>
      </div>

      <a
        href={watchUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={t('playback.header.open_youtube_aria')}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-surface text-ink-muted transition hover:text-ink-bright active:scale-90"
      >
        <Icon.ExternalLink className="size-4" />
      </a>
    </header>
  )
}
