import { useState } from 'react'
import type { Screen } from './components/Shell'
import type { User } from './mocks/auth'
import { Dashboard } from './pages/Dashboard'
import { Files } from './pages/Files'
import { Login } from './pages/Login'

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [screen, setScreen] = useState<Screen>('home')
  const [unprotectedOnly, setUnprotectedOnly] = useState(false)
  const [uploadOnOpen, setUploadOnOpen] = useState(false) // Files opens with the Upload dialog

  if (!user) return <Login onLogin={setUser} />

  // ponytail: plain state instead of a router (Bertrand, 2026-10-15); add one if URLs per screen are needed.
  function navigate(next: Screen) {
    setScreen(next)
    setUnprotectedOnly(false)
    setUploadOnOpen(false)
  }
  function logout() {
    setUser(null)
    setScreen('home')
  }

  if (screen === 'files')
    return (
      <Files
        key={String(unprotectedOnly)}
        user={user}
        unprotectedOnly={unprotectedOnly}
        uploadOnOpen={uploadOnOpen}
        onLogout={logout}
        onNavigate={navigate}
      />
    )

  return (
    <Dashboard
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
