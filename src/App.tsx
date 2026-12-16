import { useEffect, useState } from 'react'
import { currentUser, getSessionGeneration, logout as endSession, resetUploadSession, setSessionLostHandler, type User } from './api'
import type { Screen } from './components/Shell'
import { Dashboard } from './pages/Dashboard'
import { Files } from './pages/Files'
import { Login } from './pages/Login'

function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined) // undefined: still checking the session
  const [screen, setScreen] = useState<Screen>('home')
  const [unprotectedOnly, setUnprotectedOnly] = useState(false)
  const [uploadOnOpen, setUploadOnOpen] = useState(false) // Files opens with the Upload dialog
  const [visit, setVisit] = useState(0) // a new value remounts the screen in its default state

  function clearSession() {
    resetUploadSession()
    setScreen('home')
    setUnprotectedOnly(false)
    setUploadOnOpen(false)
    setUser(null)
  }

  useEffect(() => {
    setSessionLostHandler(clearSession)
    currentUser().then(setUser, () => setUser(null))
  }, [])

  if (user === undefined) {
    return (
      <main className="grid min-h-viewport place-items-center px-4">
        <p role="status" className="text-fyp-secondary text-secondary">Checking your session…</p>
      </main>
    )
  }
  if (!user) return <Login onLogin={setUser} />

  // ponytail: plain state instead of a router (Bertrand, 2026-10-15); add one if URLs per screen are needed.
  // A sidebar item (or the logo) always opens its screen in the default state,
  // even when that screen is already open: Files at the root with no search,
  // filter, selection, Details or history; the Dashboard at the top.
  function navigate(next: Screen) {
    setScreen(next)
    setUnprotectedOnly(false)
    setUploadOnOpen(false)
    setVisit((v) => v + 1)
    scrollTo(0, 0) // phones scroll the page
  }
  async function logout() {
    const generation = getSessionGeneration()
    await endSession()
    if (generation === getSessionGeneration()) clearSession()
  }

  if (screen === 'files')
    return (
      <Files
        key={`${visit}-${unprotectedOnly}`}
        user={user}
        unprotectedOnly={unprotectedOnly}
        uploadOnOpen={uploadOnOpen}
        onLogout={logout}
        onNavigate={navigate}
      />
    )

  return (
    <Dashboard
      key={visit}
      user={user}
      onLogout={logout}
      onNavigate={navigate}
      onOpenUnprotected={() => {
        setScreen('files')
        setUnprotectedOnly(true)
      }}
      onUpload={() => {
        setScreen('files')
        setUploadOnOpen(true)
      }}
    />
  )
}

export default App
