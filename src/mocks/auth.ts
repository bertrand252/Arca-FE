// Mock auth, used when VITE_USE_MOCKS=true (src/api.ts).
// Demo account only, not a real credential.
const DEMO_USER = { username: 'demo', password: 'demo' }

export async function login(username: string, password: string) {
  await new Promise((resolve) => setTimeout(resolve, 500))
  if (username !== DEMO_USER.username || password !== DEMO_USER.password) {
    throw new Error('Incorrect username or password.')
  }
  return { username, role: 'Administrator' }
}
