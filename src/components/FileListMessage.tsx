import { ArchiveBox } from './ArchiveBox'

export type FileListMessageKind = 'empty' | 'search' | 'filtered' | 'protected' | 'error'

type Props = {
  kind: FileListMessageKind
  error?: string
  onUpload: (button: HTMLButtonElement) => void
  onClearSearch: () => void
  onClearFilter: () => void
  onClearUnprotected: () => void
  onRetry: () => void
}

export function FileListMessage({ kind, error, onUpload, onClearSearch, onClearFilter, onClearUnprotected, onRetry }: Props) {
  const messages = {
    empty: ['Nothing filed away yet.', 'A home for your next final_final.pdf.', 'Upload files'],
    search: ['No search matches', 'Try a different file name or clear your search.', 'Clear search'],
    filtered: ['No files match these filters', 'Clear the protection filters to see more items.', 'Clear filters'],
    protected: ['No unprotected files found', 'Clear the filter to return to folder browsing.', 'Clear Unprotected filter'],
    error: ['Could not load files', error || 'Try loading this list again.', 'Try again'],
  }
  const [title, detail, label] = messages[kind]
  const actions = {
    empty: onUpload,
    search: onClearSearch,
    filtered: onClearFilter,
    protected: onClearUnprotected,
    error: onRetry,
  }

  return (
    <div role="row" className="grid min-h-full min-w-0 place-items-center px-4 py-8 text-center">
      <div role="cell" aria-colspan={6} className="flex min-w-0 max-w-[28rem] flex-col items-center gap-3">
        {kind === 'empty' && <ArchiveBox />}
        <div role={kind === 'error' ? 'alert' : 'status'} className="space-y-1">
          <p className="text-xl font-semibold text-primary">{title}</p>
          <p className="text-fyp-secondary text-secondary">{detail}</p>
        </div>
        <button
          type="button"
          onClick={(e) => actions[kind](e.currentTarget)}
          className="min-h-11 rounded-[3px] border border-primary px-4 text-fyp-secondary text-primary hover-fill active:bg-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {label}
        </button>
      </div>
    </div>
  )
}
