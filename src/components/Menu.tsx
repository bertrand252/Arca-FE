import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

// Popup menu: FYP/Background, 1px FYP/Border, under its button. Closes on
// Escape or a click outside. Frames: New menu 179:1008, row menu 188:12332
// (Files), row menu 331:376 (Versions), Sort 280:3363.
export function Menu({
  onClose,
  className,
  style,
  label,
  returnFocus,
  children,
}: {
  onClose: () => void
  className: string
  style?: CSSProperties
  label?: string
  returnFocus?: HTMLElement | null // the button that opened the menu
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role^=menuitem]:not(:disabled)')?.focus()
  }, [])
  return (
    <>
      <div className="fixed inset-0 z-10" onClick={onClose} />
      <div
        ref={ref}
        role="menu"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          onClose()
          returnFocus?.focus()
        }}
        style={style}
        className={`absolute z-20 flex flex-col border border-border bg-background ${className}`}
      >
        {children}
      </div>
    </>
  )
}

export function MenuItem({
  icon,
  className = '',
  danger = false,
  disabled,
  onClick,
  children,
}: {
  icon: ReactNode
  className?: string
  danger?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center gap-[10px] text-left text-fyp-secondary disabled:opacity-45 ${danger ? 'text-symbol-1' : 'text-primary'} ${className}`}
    >
      {/* Icons keep their own size, as in Figma (most are 15 × 15). */}
      <span className="flex shrink-0 items-center justify-center">{icon}</span>
      {children}
    </button>
  )
}
