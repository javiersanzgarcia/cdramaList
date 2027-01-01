import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface SettingsDataLinksProps {
  open: boolean
  text: string
  busy: boolean
  onToggle: () => void
  onChange: (value: string) => void
  onImport: () => void
}

export const SettingsDataLinks: React.FC<SettingsDataLinksProps> = ({
  open,
  text,
  busy,
  onToggle,
  onChange,
  onImport
}) => (
  <>
    <button
      type="button"
      onClick={onToggle}
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-2.5 text-xs font-semibold text-ink-soft"
    >
      <Icon.LinkIcon className="size-4" />
      {t('settings.data.import_links')}
    </button>

    {open && (
      <div className="mt-3 rounded-2xl border border-line bg-canvas/60 p-3">
        <label className="text-[11px] font-medium text-ink-muted">
          {t('settings.data.links_label')}
          <textarea
            value={text}
            onChange={(event) => onChange(event.target.value)}
            placeholder={
              'https://youtube.com/watch?v=...\nhttps://youtube.com/playlist?list=...'
            }
            rows={4}
            className="mt-1 w-full resize-y rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
          />
        </label>
        <button
          type="button"
          onClick={onImport}
          disabled={busy || !text.trim()}
          className="mt-2 w-full rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-ink-bright disabled:opacity-40"
        >
          {busy ? t('settings.data.importing') : t('settings.data.import_links')}
        </button>
      </div>
    )}
  </>
)
