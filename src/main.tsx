import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { NotFound } from './pages/NotFound'

// Screens are designed at 1440 × 1024 and must fit the window without page
// scrolling, so the UI is zoomed down on shorter or narrower windows (see
// src/index.css). Narrower too: below 1440 wide the Files names were cut to
// "A…" with the Details panel open (found 2026-10-29).
// Below 1024 wide (phones, portrait tablets) there is no zoom: those sizes
// have their own layout and the page scrolls (Bertrand, 2026-10-29).
function fitZoom() {
  const zoom = innerWidth < 1024 ? 1 : Math.min(1, innerHeight / 1024, innerWidth / 1440)
  document.documentElement.style.setProperty('--ui-zoom', String(zoom))
}
fitZoom()
addEventListener('resize', fitZoom)

const isHome = window.location.pathname === '/'
if (!isHome) document.title = 'Page not found | Arca'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isHome ? <App /> : <NotFound />}
  </StrictMode>,
)
