export function RequestError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-l-2 border-symbol-1 bg-selected px-3 py-2">
      <p role="alert" className="text-fyp-secondary text-primary">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="hover-fill min-h-11 rounded-sm border border-primary px-3 text-fyp-secondary text-primary hover:underline active:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        Try again
      </button>
    </div>
  )
}
