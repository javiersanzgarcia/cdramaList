import { useSheet } from '@/hooks/useSheet'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { AddSeriesAttachedCard } from '@/features/series/components/AddSeriesAttachedCard'
import { AddSeriesError } from '@/features/series/components/AddSeriesError'
import { AddSeriesHeader } from '@/features/series/components/AddSeriesHeader'
import { AddSeriesLoading } from '@/features/series/components/AddSeriesLoading'
import { AddSeriesPreview } from '@/features/series/components/AddSeriesPreview'
import { YouTubeLinkForm } from '@/features/series/components/YouTubeLinkForm'
import { useAddSeriesDraft } from '@/features/series/hooks/useAddSeriesDraft'
import { UI_LABELS } from '@/utils/constants'

import type React from 'react'
import type { Part, Series, SeriesDraft } from '@/features/series/types'

interface AddSeriesSheetProps {
  series: Series[]
  targetSeries?: Series
  onClose: () => void
  onSave: (draft: SeriesDraft, title: string, parts: Part[]) => void
  onOpenSettings: () => void
}

export const AddSeriesSheet: React.FC<AddSeriesSheetProps> = ({
  series,
  targetSeries,
  onClose,
  onSave,
  onOpenSettings
}) => {
  useSheet(onClose)
  const dialogRef = useDialogFocus<HTMLDivElement>()

  const {
    url,
    setUrl,
    phase,
    setPhase,
    message,
    error,
    draft,
    title,
    setTitle,
    suggestedSeries,
    candidates,
    candidateNumbers,
    candidateFinal,
    candidateMessage,
    selected,
    allSelected,
    attachedSeries,
    isAddMode,
    existingVideoIds,
    sourceLabel,
    handlePaste,
    handleAnalyze,
    togglePart,
    toggleAll,
    attachSuggested,
    createNewFromSuggestion,
    discardCandidate,
    handleAddCandidate,
    handleSave,
    setCandidateNumber,
    toggleCandidateFinal
  } = useAddSeriesDraft({ series, targetSeries, onSave })

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-series-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={UI_LABELS.close}
        className="absolute inset-0 animate-fade-in bg-overlay/70 backdrop-blur-sm"
      />

      <div
        ref={dialogRef}
        className="no-scrollbar relative max-h-[92dvh] w-full max-w-md animate-sheet-up overflow-y-auto overscroll-contain rounded-t-3xl border-t border-line bg-surface pb-[calc(env(safe-area-inset-bottom)+1rem)]"
      >
        <AddSeriesHeader isAddMode={isAddMode} onClose={onClose} />

        <div className="px-4 pt-4">
          {attachedSeries && <AddSeriesAttachedCard series={attachedSeries} />}

          {phase === 'input' && (
            <YouTubeLinkForm
              mode={isAddMode ? 'add' : 'create'}
              url={url}
              onUrlChange={setUrl}
              onPaste={handlePaste}
              onSubmit={handleAnalyze}
              onOpenSettings={onOpenSettings}
            />
          )}

          {phase === 'loading' && (
            <AddSeriesLoading message={message} onCancel={() => setPhase('input')} />
          )}

          {phase === 'error' && (
            <AddSeriesError
              isAddMode={isAddMode}
              error={error}
              onBack={() => setPhase('input')}
              onOpenSettings={onOpenSettings}
            />
          )}

          {phase === 'preview' && draft && (
            <AddSeriesPreview
              draft={draft}
              isAddMode={isAddMode}
              sourceLabel={sourceLabel}
              targetSeries={targetSeries}
              suggestedSeries={suggestedSeries}
              title={title}
              onTitleChange={setTitle}
              selected={selected}
              allSelected={allSelected}
              existingVideoIds={existingVideoIds}
              candidates={candidates}
              candidateNumbers={candidateNumbers}
              candidateFinal={candidateFinal}
              candidateMessage={candidateMessage}
              onToggleAll={toggleAll}
              onTogglePart={togglePart}
              onCandidateNumberChange={setCandidateNumber}
              onToggleCandidateFinal={toggleCandidateFinal}
              onAddCandidate={handleAddCandidate}
              onDiscardCandidate={discardCandidate}
              onAttachSuggested={attachSuggested}
              onCreateNewFromSuggestion={createNewFromSuggestion}
              onBack={() => setPhase('input')}
              onSave={handleSave}
            />
          )}
        </div>
      </div>
    </div>
  )
}
