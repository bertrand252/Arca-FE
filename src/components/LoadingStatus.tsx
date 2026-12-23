export function LoadingStatus({ children, className = 'text-secondary' }: { children: string; className?: string }) {
  return (
    <p role="status" className={`flex items-center gap-2 text-fyp-secondary ${className}`}>
      <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-[spin_0.85s_linear_5]" />
      {children}
    </p>
  )
}
