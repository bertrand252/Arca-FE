import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Screens are designed 1024 tall and must fit the window without page
// scrolling, so the UI is zoomed down on shorter windows (see src/index.css).
function fitZoom() {
  document.documentElement.style.setProperty('--ui-zoom', String(Math.min(1, innerHeight / 1024)))
}
fitZoom()
addEventListener('resize', fitZoom)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
