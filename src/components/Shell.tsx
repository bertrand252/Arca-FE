import { useState, type ReactNode } from 'react'
import type { User } from '../mocks/auth'
import { ArcaSidebarLogo } from './ArcaLogo'
import { Icon, type IconName } from './icons'

// App shell (sidebar, top bar, account menu, footer) shared by Dashboard,
// Files, and Versions. Copied from Seann's Main Page on 2026-10-15; sizes are
// read from the Dashboard frames on "Bertrand - WIP" (see
// docs/dashboard-spec.md). The footer with the system status is back at the
// bottom of the page (Seann, 2026-10-15). Only Files has a search box.
// Figma strokes here are "included in layout", so they add size like CSS borders.

export type Screen = 'home' | 'files' | 'versions'

const navItems: { id: Screen; number: string; label: string; icon: IconName }[] = [
  { id: 'home', number: '01', label: 'Home', icon: 'home' },
  { id: 'files', number: '02', label: 'Files', icon: 'files' },
  { id: 'versions', number: '03', label: 'Versions', icon: 'versions' },
]

type ShellProps = {
  active: Screen
  user: User
  uptime: string
  onLogout: () => void
  onNavigate: (screen: Screen) => void
  search?: ReactNode // left side of the top bar (Files)
  panel?: ReactNode // right of Main, full height (Files Details panel)
  tray?: ReactNode // docked bottom-right, right above the footer (Files upload tray)
  // The page is exactly the window height (no page scroll); Main scrolls
  // inside if it ever overflows. Dashboard and Files use it.
  fit?: boolean
  mainLine?: boolean // 1px FYP/Border line on Main's right (Files)
  children: ReactNode
}

export function Shell({ active, user, uptime, onLogout, onNavigate, search, panel, tray, fit, mainLine, children }: ShellProps) {
  return (
    <div className={`flex flex-col ${fit ? 'h-viewport' : 'min-h-viewport'}`}>
      <div
        className={`grid flex-1 grid-cols-[260px_1fr] ${fit ? 'min-h-0 grid-rows-[83px_minmax(0,1fr)]' : 'grid-rows-[83px_1fr]'}`}
      >
        <Sidebar active={active} onNavigate={onNavigate} />
        <TopBar user={user} onLogout={onLogout} search={search} />
        <div className="relative flex min-h-0 min-w-0">
          <main
            className={`flex min-h-0 min-w-0 flex-1 flex-col px-[35px] py-[25px] ${fit ? 'overflow-y-auto' : ''} ${mainLine ? 'border-r border-border' : ''}`}
          >
            {children}
          </main>
          {panel}
          {tray && <div className="absolute right-0 bottom-0 z-30">{tray}</div>}
        </div>
      </div>
      <Footer uptime={uptime} />
    </div>
  )
}

function Sidebar({ active, onNavigate }: { active: Screen; onNavigate: (screen: Screen) => void }) {
  return (
    <aside className="row-span-2 flex flex-col gap-[30px] border-r border-primary pt-[30px] pl-[30px]">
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
                className="relative flex h-[21px] items-center gap-[30px] text-fyp-system-data"
              >
                {item.id === active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-[-11px] left-[-30px] h-[44px] w-[259px] border-l-[6px] border-primary bg-selected"
                  />
                )}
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

function TopBar({ user, onLogout, search }: { user: User; onLogout: () => void; search?: ReactNode }) {
  return (
    <header className="flex items-center justify-between border-b border-border px-[33px]">
      {search ?? <span />}
      {/* The upload icon was removed from the top bar (2026-10-15). */}
      <div className="relative flex items-center text-primary">
        <AccountMenu user={user} onLogout={onLogout} />
      </div>
    </header>
  )
}

// Not sticky: it sits after the content, at the bottom of the window when the
// page is shorter than the window.
function Footer({ uptime }: { uptime: string }) {
  return (
    <footer className="flex items-center justify-between border-t border-border px-[30px] pt-[18px] pb-[28px] font-sans text-[12px] leading-[15px] font-normal text-secondary">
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
        className="flex items-center gap-[15px] text-fyp-body text-primary"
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
              className="flex w-full items-center gap-[10px] p-[15px] text-fyp-secondary text-primary"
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
