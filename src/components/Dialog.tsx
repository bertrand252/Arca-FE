import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'

// Pop-up style from the Files frames on "Bertrand - WIP" (e.g. 179:866):
// FYP/Background, 1px FYP/Border, radius 2, padding 25, gap 15, centered over
// FYP/Primary at 60%. Title in FYP/Header with a "×" on the right.

export const button = {
  secondary: 'hover-fill rounded-[2px] border border-border px-[10px] py-[8px] text-fyp-button text-primary',
  primary: 'hover-dim rounded-[2px] bg-primary px-[10px] py-[8px] text-fyp-button text-background disabled:opacity-40',
  danger: 'hover-fill rounded-[2px] border border-symbol-1 px-[10px] py-[8px] text-fyp-button text-symbol-1',
}

const focusable = 'button:not(:disabled), input, [href], [tabindex]:not([tabindex="-1"])'

type DialogProps = {
  title: string
  width: string // Tailwind width class, e.g. "w-[440px]"
  onClose: () => void
  // Where focus goes when the dialog closes; defaults to whatever had focus
  // when it opened (pass the menu's button when a menu item opened it).
  returnFocus?: HTMLElement | null
  children: ReactNode
}

export function Dialog({ title, width, onClose, returnFocus, children }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    const opener = returnFocus ?? (document.activeElement as HTMLElement | null)
    const box = ref.current
    const first = box?.querySelector<HTMLElement>('[data-autofocus]') ?? box?.querySelector<HTMLElement>(focusable)
    first?.focus()
    return () => opener?.focus()
  }, []) // only on open and close

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
    } else if (e.key === 'Tab' && ref.current) {
      // Keep Tab inside the dialog.
      const items = [...ref.current.querySelectorAll<HTMLElement>(focusable)]
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
  }

  return (
    // On small screens the dialog keeps 16 from the edges and shrinks to fit.
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/60 p-[16px]">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className={`flex max-h-full max-w-full flex-col gap-[15px] overflow-y-auto rounded-[2px] border border-border bg-background p-[20px] sm:p-[25px] ${width}`}
      >
        <div className="flex items-center justify-between gap-[10px]">
          <h2 id={titleId} className="text-fyp-header text-primary">
            {title}
          </h2>
          <button type="button" aria-label="Close" onClick={onClose} className="hover-dim text-fyp-header text-primary">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// Footer row: an optional note on the left, buttons on the right.
export function DialogFooter({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    // Wraps on phones: the note above the buttons.
    <div className="flex flex-wrap items-center justify-between gap-[10px]">
      <p className="text-fyp-secondary text-secondary sm:whitespace-nowrap">{note}</p>
      <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-[10px]">{children}</div>
    </div>
  )
}
