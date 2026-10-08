import { useState } from 'react'
import type { User } from './mocks/auth'
import { Dashboard } from './pages/Dashboard'
import { Login } from './pages/Login'

function App() {
  const [user, setUser] = useState<User | null>(null)

  if (!user) return <Login onLogin={setUser} />

  // ponytail: Dashboard is the only signed-in screen; add routing when Files or Versions is built.
  return <Dashboard user={user} onLogout={() => setUser(null)} />
}

export default App
