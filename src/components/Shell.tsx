import { useState, type ReactNode } from 'react'
import type { User } from '../mocks/auth'
import { ArcaSidebarLogo } from './ArcaLogo'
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
  onLogout: () => void
  onNavigate: (screen: Screen) => void
  onUpload: () => void // top-bar upload icon
  search?: ReactNode // left side of the top bar (Files)
  padY?: string // Main's top/bottom padding: 25 (Dashboard), 22 (Seann's Files frames)
  panel?: ReactNode // right of Main, full height (Files Details panel)
  tray?: ReactNode // docked bottom-right, right above the footer (Files upload tray)
  // The page is exactly the window height (no page scroll); Main scrolls
  // inside if it ever overflows. Dashboard and Files use it.
  fit?: boolean
  mainLine?: boolean // 1px FYP/Border line on Main's right (Files)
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
  tray,
  fit,
  mainLine,
  children,
}: ShellProps) {
  // Below 1024 wide (phones, portrait tablets; no Figma frames yet, Bertrand
  // approved our layout on 2026-10-29): no sidebar but a bottom nav, the top
  // bar wraps, the page scrolls, and there is no zoom (src/main.tsx).
  return (
    <div className={`flex min-h-viewport flex-col ${fit ? 'lg:h-viewport' : ''}`}>
      <div
        className={`flex flex-1 flex-col lg:grid lg:grid-cols-[260px_1fr] ${fit ? 'lg:min-h-0 lg:grid-rows-[83px_minmax(0,1fr)]' : 'lg:grid-rows-[83px_1fr]'}`}
      >
        <Sidebar active={active} onNavigate={onNavigate} />
        <TopBar user={user} onLogout={onLogout} onUpload={onUpload} search={search} />
        <div className="relative flex min-h-0 min-w-0 flex-1">
          <main
            className={`flex min-h-0 min-w-0 flex-1 flex-col px-[16px] py-[16px] lg:px-[35px] ${padY} ${fit ? 'lg:overflow-y-auto' : ''} ${mainLine ? 'lg:border-r lg:border-border' : ''}`}
          >
            {children}
          </main>
          {panel}
          {tray && <div className="fixed inset-x-0 bottom-[57px] z-30 lg:absolute lg:inset-x-auto lg:right-0 lg:bottom-0">{tray}</div>}
        </div>
      </div>
      <Footer uptime={uptime} />
      <BottomNav active={active} onNavigate={onNavigate} />
    </div>
  )
}

// Phones and portrait tablets: the two sidebar items as a bar fixed at the
// bottom, 56 high plus a 1px FYP/Primary line on top. The active item gets the
// sidebar's FYP/Selected fill with a 4px FYP/Primary bar on top.
function BottomNav({ active, onNavigate }: { active: Screen; onNavigate: (screen: Screen) => void }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex h-[57px] border-t border-primary bg-background lg:hidden">
      {navItems.map((item) => (
        <a
          key={item.id}
          href="#"
          onClick={(e) => {
            e.preventDefault()
            onNavigate(item.id)
          }}
          aria-current={item.id === active ? 'page' : undefined}
          className={`flex flex-1 items-center justify-center gap-[12px] text-fyp-system-data ${item.id === active ? 'border-t-[4px] border-primary bg-selected' : ''}`}
        >
          <Icon name={item.icon} className="text-primary" />
          <span className="text-secondary">{item.number}</span>
          <span className="text-shell-ink">{item.label}</span>
        </a>
      ))}
    </nav>
  )
}

function Sidebar({ active, onNavigate }: { active: Screen; onNavigate: (screen: Screen) => void }) {
  return (
    <aside className="row-span-2 hidden flex-col gap-[30px] border-r border-primary pt-[30px] pl-[30px] lg:flex">
      <div className="w-[199px] border-b border-border pb-[5px]">
        <ArcaSidebarLogo className="block h-[37px] w-[152px] text-primary" />
        <p className="w-[152px] font-mono text-[11px] leading-[normal] font-normal text-primary uppercase">
          Private digital archive
        </p>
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
                className="group relative flex h-[21px] items-center gap-[30px] text-fyp-system-data"
              >
                {/* Active: FYP/Selected with the 6px bar. Hover: the same fill without the bar. */}
                <span
                  aria-hidden="true"
                  className={`absolute top-[-11px] left-[-30px] h-[44px] w-[259px] bg-selected ${item.id === active ? 'border-l-[6px] border-primary' : 'hidden group-hover:block'}`}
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

function TopBar({ user, onLogout, onUpload, search }: { user: User; onLogout: () => void; onUpload: () => void; search?: ReactNode }) {
  return (
    // Below 1024: the logo on the left, and the search box on its own row under it.
    <header className="flex flex-wrap items-center justify-between gap-y-[12px] border-b border-border px-[16px] py-[12px] lg:flex-nowrap lg:px-[33px] lg:py-0">
      <ArcaSidebarLogo className="h-[28px] w-[115px] text-primary lg:hidden" />
      {search ? <div className="order-last w-full lg:order-none lg:w-auto">{search}</div> : <span className="hidden lg:block" />}
      {/* Upload icon 15 × 19, 25 before the user name (Seann's Files frames, back on 2026-10-29). */}
      <div className="relative flex items-center gap-[25px] text-primary">
        <button type="button" aria-label="Upload files" onClick={onUpload} className="hover-dim flex">
          <Icon name="upload" />
        </button>
        <AccountMenu user={user} onLogout={onLogout} />
      </div>
    </header>
  )
}

// Not sticky: it sits after the content, at the bottom of the window when the
// page is shorter than the window.
function Footer({ uptime }: { uptime: string }) {
  return (
    // Below 1024 the two groups stack, and the bottom padding clears the bottom nav.
    <footer className="flex flex-col items-start gap-[8px] border-t border-border px-[16px] pt-[18px] pb-[85px] font-sans text-[12px] leading-[15px] font-normal text-secondary lg:flex-row lg:items-center lg:justify-between lg:px-[30px] lg:pb-[28px]">
      <p className="flex items-center gap-[17px]">
        <span>ARCA</span>
        <span>/</span>
        <span>PRIVATE DIGITAL ARCHIVE</span>
      </p>
      <p className="flex items-center gap-[13px]">
        <span className="size-[7px] rounded-full bg-status-online" />
        <span>SYSTEM ONLINE</span>
        <span aria-hidden="true">|</span>
        <span>UPTIME {uptime}</span>
      </p>
    </footer>
  )
}

function AccountMenu({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="hover-link flex items-center gap-[15px] text-fyp-body text-primary"
      >
        {user.username}
        <Icon name="caret" />
      </button>
      {open && (
        <>
          {/* Click anywhere outside the menu to close it. */}
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="absolute top-[39px] right-0 z-20 w-[200px] rounded-[2px] border border-border bg-background"
          >
            <div className="flex flex-col gap-[5px] border-b border-border p-[15px]">
              <span className="text-fyp-body text-primary">{user.username}</span>
              <span className="text-fyp-secondary text-secondary">{user.role}</span>
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={onLogout}
              className="hover-fill flex w-full items-center gap-[10px] p-[15px] text-fyp-secondary text-primary"
            >
              <Icon name="logout" />
              Log out
            </button>
          </div>
        </>
      )}
    </>
  )
}
