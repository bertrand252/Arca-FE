import { ArcaLogo } from '../components/ArcaLogo'
import { ArchiveBox } from '../components/ArchiveBox'

export function NotFound() {
  return (
    <div className="flex min-h-viewport flex-col gap-8 px-5 py-6 sm:px-[50px] sm:py-[35px]">
      <header className="border-b border-border pb-4">
        <ArcaLogo className="aspect-[245/65] w-32 text-primary" />
      </header>
      <main className="grid flex-1 place-items-center">
        <div className="w-full max-w-[560px] border border-border px-6 py-9 sm:px-12 sm:py-14">
          <div className="mb-4 flex items-end justify-between gap-4">
            <p className="font-mono text-lg text-symbol-1">404</p>
            <ArchiveBox />
          </div>
          <h1 className="mt-2 text-4xl font-bold leading-tight text-primary sm:text-5xl">Page not found</h1>
          <p className="mt-4 text-base text-secondary sm:text-lg">We checked the box. This page isn’t in it.</p>
          <a
            href="/"
            className="hover-dim mt-8 inline-flex min-h-11 items-center rounded-[3px] bg-primary px-5 py-2 text-base font-medium text-background active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring"
          >
            Go to Dashboard
          </a>
        </div>
      </main>
      <footer className="border-t border-border pt-4 text-fyp-secondary text-secondary">
        ARCA / PRIVATE DIGITAL ARCHIVE
      </footer>
    </div>
  )
}
