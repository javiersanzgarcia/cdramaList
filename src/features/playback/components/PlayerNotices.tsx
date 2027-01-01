import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface PlayerNoticesProps {
  playerError: boolean
  watchUrl: string
  endedCurrent: boolean
  hasNext: boolean
  autoNext: boolean
  complete: boolean
  onNextPart: () => void
}

export const PlayerNotices: React.FC<PlayerNoticesProps> = ({
  playerError,
  watchUrl,
  endedCurrent,
  hasNext,
  autoNext,
  complete,
  onNextPart
}) => (
  <>
    {playerError && (
      <div className="mb-3 flex items-start gap-2 rounded-2xl border border-warning/20 bg-warning/5 px-3 py-2.5 text-[11px] leading-relaxed text-warning-softer/85">
        <Icon.Info className="mt-0.5 size-4 shrink-0" />
        <span>
          Este vídeo no se puede reproducir aquí (puede tener restricciones).{' '}
          <a
            href={watchUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold underline underline-offset-2"
          >
            {t('playback.player.open_in_youtube')}
          </a>
          .
        </span>
      </div>
    )}

    {endedCurrent && !hasNext && (
      <div className="mb-3 flex items-center gap-2 rounded-2xl border border-success/20 bg-success/10 px-3 py-2.5 text-[11px] font-medium text-success-soft">
        <Icon.Check className="size-4 shrink-0" />
        {t('playback.player.ended_no_next')}
      </div>
    )}

    {endedCurrent && hasNext && !autoNext && (
      <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-brand/20 bg-brand/10 px-3 py-2.5 text-[11px] text-brand-softer">
        <span className="font-medium">{t('playback.player.part_ended')}</span>
        <button
          type="button"
          onClick={onNextPart}
          className="shrink-0 rounded-full bg-brand px-3 py-1.5 font-semibold text-ink-bright transition hover:bg-brand-bright active:scale-95"
        >
          {t('playback.player.next_part')}
        </button>
      </div>
    )}

    {complete && !(endedCurrent && !hasNext) && (
      <div className="mb-3 flex items-center gap-2 rounded-2xl border border-success/20 bg-success/5 px-3 py-2.5 text-[11px] font-medium text-success-softer/90">
        <Icon.Check className="size-4 shrink-0" />
        {t('playback.player.all_completed')}
      </div>
    )}
  </>
)
