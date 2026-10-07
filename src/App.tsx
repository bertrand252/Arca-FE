import { useState } from 'react'
import type { User } from './mocks/auth'
import { Login } from './pages/Login'

function App() {
  const [user, setUser] = useState<User | null>(null)

  if (!user) return <Login onLogin={setUser} />

  // ponytail: placeholder until the Dashboard screen is built; add routing then.
  return (
    <main className="p-8">
      <h1 className="text-fyp-title">Dashboard</h1>
      <p className="text-fyp-body">Signed in as {user.username}</p>
    </main>
  )
}

export default App
