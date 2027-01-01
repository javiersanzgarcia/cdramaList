import { t } from '@/i18n'

import type { SeriesStatus } from '@/features/series/types'

export const statusOrder: SeriesStatus[] = ['watching', 'planned', 'completed']

export const statusMeta: Record<
  SeriesStatus,
  { label: string; badge: string; dot: string; description: string }
> = {
  planned: {
    label: t('series.status.planned.label'),
    badge: 'bg-warning/90 text-on-warning',
    dot: 'bg-warning',
    description: t('series.status.planned.description')
  },
  watching: {
    label: t('series.status.watching.label'),
    badge: 'bg-brand/90 text-ink-bright',
    dot: 'bg-brand-bright',
    description: t('series.status.watching.description')
  },
  completed: {
    label: t('series.status.completed.label'),
    badge: 'bg-success-strong/90 text-ink-bright',
    dot: 'bg-success',
    description: t('series.status.completed.description')
  }
}
