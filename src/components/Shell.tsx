import { useEffect, useRef, useState, type ReactNode } from 'react'
import { getSystem, USE_MOCKS, type User } from '../api'
import { UploadTray } from '../pages/FilesDialogs'
import { ArcaSidebarLogo } from './ArcaLogo'
import { ThemeSwitch } from './ThemeSwitch'
import { Icon, type IconName } from './icons'

// App shell (sidebar, top bar, account menu, footer) shared by Dashboard and
// Files (Versions is a sub-page of Files since 2026-10-29). Copied from Seann's Main Page on 2026-10-15; sizes are
// read from the Dashboard frames on "Bertrand - WIP" (see
// docs/dashboard-spec.md). The footer with the system status is back at the
// bottom of the page (Seann, 2026-10-15). Only Files has a search box.
// Figma strokes here are "included in layout", so they add size like CSS borders.

export type Screen = 'home' | 'files'

const navItems: { id: Screen; number: string; label: string; icon: IconName }[] = [
  { id: 'home', number: '01', label: 'Home', icon: 'home' },
  { id: 'files', number: '02', label: 'Files', icon: 'files' },
]

type ShellProps = {
  active: Screen
  user: User
  uptime: string
  onLogout: () => Promise<void>
  onNavigate: (screen: Screen) => void
  onUpload: () => void // top-bar upload icon
  search?: ReactNode // left side of the top bar (Files)
  padY?: string // Main's top/bottom padding: 25 (Dashboard), 22 (Seann's Files frames)
  panel?: ReactNode // right of Main, full height (Files Details panel)
  // The page is exactly the window height (no page scroll); Main scrolls
  // inside if it ever overflows. Dashboard and Files use it.
  fit?: boolean
  mainLine?: boolean // 1px FYP/Border line on Main's right (Files)
  mobileFilesToolbar?: boolean // the Files heading owns the phone upload action
  compactFiles?: boolean // use a narrower sidebar and preserve text size on laptops
  children: ReactNode
}

export function Shell({
  active,
  user,
  uptime,
  onLogout,
  onNavigate,
  onUpload,
  search,
  padY = 'lg:py-[25px]',
  panel,
  fit,
  mainLine,
  mobileFilesToolbar,
  compactFiles,
  children,
}: ShellProps) {
  // Below 1024 wide (phones, portrait tablets; no Figma frames yet, Bertrand
  // approved our layout on 2026-10-29): the sidebar opens from a burger in the
  // top bar, the top bar wraps, the page scrolls, and there is no zoom
  // (src/main.tsx).
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className={`flex min-h-viewport flex-col ${fit ? 'lg:h-viewport' : ''} ${compactFiles ? 'files-laptop-scale' : ''}`}>
      <div
        className={`flex flex-1 flex-col lg:grid lg:grid-cols-[260px_1fr] ${fit ? 'lg:min-h-0 lg:grid-rows-[83px_minmax(0,1fr)]' : 'lg:grid-rows-[83px_1fr]'} ${compactFiles ? 'lg:max-[1281px]:grid-cols-[172px_minmax(0,1fr)] lg:max-[1281px]:grid-rows-[64px_minmax(0,1fr)]' : ''}`}
      >
        <Sidebar active={active} onNavigate={onNavigate} compactFiles={compactFiles} />
        {menuOpen && (
          <SidebarDrawer
            active={active}
            onClose={() => setMenuOpen(false)}
            onNavigate={(screen) => {
              setMenuOpen(false)
              onNavigate(screen)
            }}
          />
        )}
        <TopBar
          user={user}
          onLogout={onLogout}
          onUpload={onUpload}
          onMenu={() => setMenuOpen(true)}
          onNavigate={onNavigate}
          search={search}
          mobileFilesToolbar={mobileFilesToolbar}
          compactFiles={compactFiles}
        />
        {/* Below 1024 the search box is its own row under the top bar and scrolls
            away with the page; only the top bar stays (Bertrand, 2026-10-29). */}
        {search && <div className="border-b border-border px-[16px] py-[12px] lg:hidden">{search}</div>}
        <div className="relative flex min-h-0 min-w-0 flex-1">
          <main
            className={`flex min-h-0 min-w-0 flex-1 flex-col px-[16px] py-[16px] lg:px-[35px] ${padY} ${fit ? 'lg:overflow-y-auto' : ''} ${mainLine ? 'lg:border-r lg:border-border' : ''} ${compactFiles ? 'lg:max-[1281px]:px-5 lg:max-[1281px]:py-4' : ''}`}
          >
            {children}
          </main>
          {panel}
          {/* The upload tray on every screen, so uploads stay visible (and keep
              running: their queue is outside React) after switching screens. */}
          <div className="fixed inset-x-0 bottom-0 z-30 lg:absolute lg:inset-x-auto lg:right-0 lg:bottom-0">
            <UploadTray />
          </div>
        </div>
      </div>
      <Footer uptime={uptime} />
    </div>
  )
}

// Phones and portrait tablets: the same sidebar slides over the page from the
// left, over FYP/Primary at 60% (like the dialogs). "×", Escape, a tap outside,
// or choosing a screen closes it.
function SidebarDrawer({
  active,
  onClose,
  onNavigate,
}: {
  active: Screen
  onClose: () => void
  onNavigate: (screen: Screen) => void
}) {
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    close.current?.focus()
    return () => opener?.focus()
  }, [])
  return (
    <div className="fixed inset-0 z-50 lg:hidden" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="absolute inset-0 bg-scrim/60" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Menu" className="absolute inset-y-0 left-0 flex w-[260px] bg-background">
        <Sidebar active={active} onNavigate={onNavigate} drawer />
        <button
          ref={close}
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          className="hover-dim absolute top-[16px] right-[16px] flex text-primary"
        >
          <Icon name="close" />
        </button>
      </div>
    </div>
  )
}

// The Arca logo goes back to the Dashboard (Bertrand, 2026-10-29).
// ponytail: href="#" and App state instead of a router, like the nav items.
function HomeLink({
  onNavigate,
  className,
  children,
}: {
  onNavigate: (screen: Screen) => void
  className: string
  children: ReactNode
}) {
  return (
    <a
      href="#"
      aria-label="Arca, go to the Dashboard"
      onClick={(e) => {
        e.preventDefault()
        onNavigate('home')
      }}
      className={`hover-dim ${className}`}
    >
      {children}
    </a>
  )
}

function Sidebar({ active, onNavigate, drawer = false, compactFiles }: { active: Screen; onNavigate: (screen: Screen) => void; drawer?: boolean; compactFiles?: boolean }) {
  return (
    <aside
      className={`row-span-2 flex-col gap-[30px] border-r border-primary pt-[30px] pl-[30px] ${drawer ? 'flex flex-1' : 'hidden lg:flex'} ${compactFiles ? 'lg:max-[1281px]:gap-6 lg:max-[1281px]:pt-5 lg:max-[1281px]:pl-4' : ''}`}
    >
      <div className={`w-[199px] border-b border-border pb-[5px] ${compactFiles ? 'lg:max-[1281px]:w-[140px]' : ''}`}>
        <HomeLink onNavigate={onNavigate} className={`block w-[152px] ${compactFiles ? 'lg:max-[1281px]:w-[140px]' : ''}`}>
          <ArcaSidebarLogo className="block h-[37px] w-full text-primary" />
          <p className={`font-mono text-[11px] leading-[normal] font-normal text-primary uppercase ${compactFiles ? 'lg:max-[1281px]:text-[10px]' : ''}`}>
            Private digital archive
          </p>
        </HomeLink>
      </div>
      <nav>
        <ul className="flex flex-col gap-[30px]">
          {navItems.map((item) => (
            <li key={item.id}>
              {/* ponytail: href="#" and App state instead of a router. */}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  onNavigate(item.id)
                }}
                aria-current={item.id === active ? 'page' : undefined}
                className={`group relative flex h-[21px] items-center gap-[30px] text-fyp-system-data ${compactFiles ? 'lg:max-[1281px]:gap-3' : ''}`}
              >
                {/* Active: FYP/Selected with the 6px bar. Hover: the same fill without the bar. */}
                <span
                  aria-hidden="true"
                  className={`absolute top-[-11px] left-[-30px] h-[44px] w-[259px] bg-selected ${item.id === active ? 'border-l-[6px] border-primary' : 'hidden group-hover:block'} ${compactFiles ? 'lg:max-[1281px]:-left-4 lg:max-[1281px]:w-[171px]' : ''}`}
                />
                <Icon name={item.icon} className="relative text-primary" />
                <span className="relative w-[20px] text-secondary">{item.number}</span>
                <span className="relative text-shell-ink">{item.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}

function TopBar({
  user,
  onLogout,
  onUpload,
  onMenu,
  onNavigate,
  search,
  mobileFilesToolbar,
  compactFiles,
}: {
  user: User
  onLogout: () => Promise<void>
  onUpload: () => void
  onMenu: () => void
  onNavigate: (screen: Screen) => void
  search?: ReactNode
  mobileFilesToolbar?: boolean
  compactFiles?: boolean
}) {
  return (
    // Below 1024: burger and logo on the left, and the bar sticks to the top of
    // the window while the page scrolls (the search row is in Shell, under it).
    <header className={`sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-background px-[12px] py-[12px] sm:px-[16px] lg:static lg:z-auto lg:px-[33px] lg:py-0 ${mobileFilesToolbar ? 'max-md:py-2' : ''}`}>
      <div className="flex shrink-0 items-center gap-2 sm:gap-[16px] lg:hidden">
        <button type="button" aria-label="Open menu" onClick={onMenu} className={`hover-dim flex size-[24px] items-center justify-center text-primary ${mobileFilesToolbar ? 'max-md:size-11' : ''}`}>
          <Icon name="menu" />
        </button>
        <HomeLink onNavigate={onNavigate} className={`flex items-center ${mobileFilesToolbar ? 'max-md:min-h-11' : ''}`}>
          <ArcaSidebarLogo className="h-[28px] w-[90px] text-primary sm:w-[115px]" />
        </HomeLink>
      </div>
      {search ? <div className={`hidden lg:block ${compactFiles ? 'lg:max-[1281px]:w-full lg:max-[1281px]:max-w-[520px] lg:max-[1281px]:min-w-0' : ''}`}>{search}</div> : <span className="hidden lg:block" />}
      {/* Upload icon 15 × 19, 25 before the user name (Seann's Files frames, back on 2026-10-29). */}
      <div className={`relative flex min-w-0 items-center gap-1 text-primary sm:gap-[12px] ${compactFiles ? 'lg:max-[1281px]:shrink-0 lg:max-[1281px]:max-w-[38%]' : ''}`}>
        <button type="button" aria-label="Upload files" onClick={onUpload} className={`hover-fill grid size-11 shrink-0 place-items-center rounded-[3px] active:bg-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${mobileFilesToolbar ? 'max-md:hidden' : ''}`}>
          <Icon name="upload" />
        </button>
        <ThemeSwitch />
        <AccountMenu user={user} onLogout={onLogout} mobileFilesToolbar={mobileFilesToolbar} />
      </div>
    </header>
  )
}

// 200 000 s → "2D 07H 33M", the footer's format.
export function formatUptime(seconds: number) {
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
  return `${Math.floor(seconds / 86400)}D ${pad((seconds % 86400) / 3600)}H ${pad((seconds % 3600) / 60)}M`
}

// Not sticky: it sits after the content, at the bottom of the window when the
// page is shorter than the window.
// `uptime` is the mock value; with the API it is the server uptime from
// GET /api/dashboard/system/ (since the OS booted).
function Footer({ uptime: mockUptime }: { uptime: string }) {
  const [uptime, setUptime] = useState<string | null>(USE_MOCKS ? mockUptime : null)
  useEffect(() => {
    if (USE_MOCKS) return
    let active = true
    getSystem().then(
      (s) => { if (active) setUptime(formatUptime(s.uptime_seconds)) },
      () => { if (active) setUptime('Unavailable') },
    )
    return () => { active = false }
  }, [])
  return (
    <footer className="flex flex-col items-center gap-2 border-t border-border px-4 pt-[18px] pb-7 text-center font-sans text-[12px] leading-[15px] font-normal text-secondary md:items-start md:text-left lg:flex-row lg:items-center lg:justify-between lg:px-[30px]">
      <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 md:gap-x-[17px]">
        <span>ARCA</span>
        <span>/</span>
        <span>PRIVATE DIGITAL ARCHIVE</span>
      </p>
      <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 md:gap-x-[13px]">
        <span className="inline-flex items-center gap-2 whitespace-nowrap md:gap-[13px]">
          <span aria-hidden="true" className="size-[7px] shrink-0 rounded-full bg-status-online" />
          SYSTEM ONLINE
        </span>
        <span aria-hidden="true" className="hidden md:inline">|</span>
        <span className="whitespace-nowrap">UPTIME {uptime ?? 'Loading…'}</span>
      </p>
    </footer>
  )
}

function AccountMenu({ user, onLogout, mobileFilesToolbar }: { user: User; onLogout: () => Promise<void>; mobileFilesToolbar?: boolean }) {
  const [open, setOpen] = useState(false)
  const [logoutState, setLogoutState] = useState<'idle' | 'pending' | 'failed'>('idle')
  const pending = logoutState === 'pending'

  async function logOut() {
    if (pending) return
    setLogoutState('pending')
    try {
      await onLogout()
    } catch {
      setLogoutState('failed')
    }
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => { if (!pending) setOpen((v) => !v) }}
        className={`hover-link flex min-w-0 items-center gap-2 text-fyp-body text-primary sm:gap-[15px] ${mobileFilesToolbar ? 'max-md:min-h-11 max-md:min-w-11' : ''}`}
      >
        <span className="truncate">{user.username}</span>
        <Icon name="caret" className="shrink-0" />
      </button>
      {open && (
        <>
          {/* Click anywhere outside the menu to close it. */}
          <div className="fixed inset-0 z-10" onClick={() => { if (!pending) setOpen(false) }} />
          <div
            role="menu"
            className="absolute top-full right-0 z-20 w-[200px] rounded-[2px] border border-border bg-background"
          >
            <div className="flex flex-col gap-[5px] border-b border-border p-[15px]">
              <span className="break-all text-fyp-body text-primary">{user.username}</span>
              {user.role && <span className="text-fyp-secondary text-secondary">{user.role}</span>}
            </div>
            {logoutState === 'failed' && (
              <p role="alert" className="px-[15px] pt-3 text-fyp-secondary text-symbol-1">
                Couldn’t confirm logout. Try again before leaving.
              </p>
            )}
            <span role="status" className="sr-only">{pending ? 'Logging out…' : ''}</span>
            <button
              type="button"
              role="menuitem"
              onClick={logOut}
              disabled={pending}
              className="hover-fill flex w-full items-center gap-[10px] p-[15px] text-fyp-secondary text-primary focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon name="logout" />
              {pending ? 'Logging out…' : logoutState === 'failed' ? 'Retry logout' : 'Log out'}
            </button>
          </div>
        </>
      )}
    </>
  )
}
