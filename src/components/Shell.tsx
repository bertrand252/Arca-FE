import { useState, type ReactNode } from 'react'
import type { User } from '../mocks/auth'
import { ArcaLogo } from './ArcaLogo'
import { Icon, type IconName } from './icons'

// App shell (sidebar, top bar, footer, account menu) shared by Dashboard,
// Files, and Versions. Copied from Seann's Main Page (54:133); sizes are read
// from the Dashboard frames on "Bertrand - WIP" (see docs/dashboard-spec.md).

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
  children: ReactNode
}

export function Shell({ active, user, uptime, onLogout, children }: ShellProps) {
  return (
    <div className="grid min-h-screen grid-cols-[260px_1fr] grid-rows-[83px_1fr_62px]">
      <Sidebar active={active} />
      <TopBar user={user} onLogout={onLogout} />
      <main className="min-w-0 px-[35px] py-[25px]">{children}</main>
      <Footer uptime={uptime} />
    </div>
  )
}

function Sidebar({ active }: { active: Screen }) {
  return (
    <aside className="row-span-2 border-r border-primary pt-[30px] pl-[30px]">
      <ArcaLogo className="ml-px block h-[40.7px] w-[149.9px] text-primary" />
      <p className="font-mono text-[12px] leading-[normal] font-normal text-shell-ink uppercase">
        Private digital archive
      </p>
      <div className="my-[29.5px] h-px w-[220px] bg-border" />
      <nav>
        <ul className="flex flex-col gap-[29px]">
          {navItems.map((item) => (
            <li key={item.id}>
              {/* ponytail: href="#" until routing exists (Files and Versions are not built yet). */}
              <a
                href="#"
                aria-current={item.id === active ? 'page' : undefined}
                className="relative flex h-[21px] items-center text-fyp-system-data"
              >
                {item.id === active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-[-9.7px] left-[-30px] h-[44px] w-[259px] border-l-[6px] border-primary bg-selected"
                  />
                )}
                <span className="relative w-[46.5px] text-primary">
                  <Icon name={item.icon} />
                </span>
                <span className="relative w-[50px] text-secondary">{item.number}</span>
                <span className="relative text-shell-ink">{item.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}

function TopBar({ user, onLogout }: { user: User; onLogout: () => void }) {
  return (
    <header className="flex items-center justify-between border-b border-border px-[33px]">
      <label className="flex h-[36px] w-[641.2px] items-center gap-[15px] rounded-[2px] border border-border pl-[10px]">
        <Icon name="search" className="size-[17.2px] shrink-0 text-primary" />
        {/* ponytail: search is visual only until the Files screen and API exist. */}
        <input
          type="search"
          aria-label="Search"
          placeholder="Search files, folders, or keywords..."
          className="min-w-0 flex-1 bg-transparent text-fyp-body text-primary outline-none placeholder:text-secondary"
        />
      </label>
      <div className="relative flex items-center gap-[25px] text-primary">
        <Icon name="bell" />
        <AccountMenu user={user} onLogout={onLogout} />
      </div>
    </header>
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

function Footer({ uptime }: { uptime: string }) {
  return (
    <footer className="col-span-2 flex items-center justify-between border-t border-border px-[30px] pt-[18px] pb-[28px] font-sans text-[12px] leading-[normal] font-normal text-secondary">
      <div className="flex gap-[17px]">
        <span>ARCA</span>
        <span>/</span>
        <span>PRIVATE DIGITAL ARCHIVE</span>
      </div>
      <div className="flex items-center gap-[13px]">
        <span className="size-[7px] rounded-full bg-status-online" />
        <span>SYSTEM ONLINE</span>
        <span>|</span>
        <span>UPTIME {uptime}</span>
      </div>
    </footer>
  )
}
