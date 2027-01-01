import { partLabel } from '@/features/series/services/parts'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { Part } from '@/features/series/types'

interface PlayerCurrentPartProps {
  part: Part
  index: number
  duration?: string
  watched: boolean
  onToggleWatched: () => void
}

export const PlayerCurrentPart: React.FC<PlayerCurrentPartProps> = ({
  part,
  index,
  duration,
  watched,
  onToggleWatched
}) => (
  <div className="flex items-start justify-between gap-3">
    <div className="min-w-0 flex-1">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-soft">
        {partLabel(part, index)}
        {duration && <span className="ml-1.5 text-ink-subtle">· {duration}</span>}
      </p>
      <h2 className="mt-1 text-base font-semibold leading-snug text-ink">{part.title}</h2>
    </div>

    <button
      type="button"
      onClick={onToggleWatched}
      aria-pressed={watched}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[11px] font-semibold transition active:scale-95 ${
        watched
          ? 'border-success/30 bg-success/10 text-success-soft'
          : 'border-line bg-surface text-ink-muted hover:text-ink-strong'
      }`}
    >
      <Icon.Check className="size-3.5" />
      {watched ? t('playback.player.marked') : t('playback.player.mark_button')}
    </button>
  </div>
)
