import { useEffect, useState } from 'react'

const deviceTheme = window.matchMedia('(prefers-color-scheme: dark)')

function isDark() {
  const selected = document.documentElement.dataset.theme
  return selected ? selected === 'dark' : deviceTheme.matches
}

export function ThemeSwitch() {
  const [dark, setDark] = useState(isDark)

  useEffect(() => {
    const update = () => setDark(isDark())
    deviceTheme.addEventListener('change', update)
    return () => deviceTheme.removeEventListener('change', update)
  }, [])

  function toggle() {
    const next = !dark
    const theme = next ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    setDark(next)
    try {
      localStorage.setItem('arca-theme', theme)
    } catch {
      // Keep the choice for this page when browser storage is unavailable.
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-label="Dark mode"
      aria-checked={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggle}
      className="hover-fill grid size-11 shrink-0 place-items-center rounded-[3px] active:bg-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span aria-hidden="true" className={dark ? 'theme-moon' : 'theme-sun'} />
    </button>
  )
}
