// Mock auth until the Django API contract exists (see docs/api.md once added).
// Demo account only, not a real credential.
const DEMO_USER = { username: 'demo', password: 'demo' }

export type User = { username: string; role: string }

export async function login(username: string, password: string): Promise<User> {
  await new Promise((resolve) => setTimeout(resolve, 500))
  if (username !== DEMO_USER.username || password !== DEMO_USER.password) {
    throw new Error('Incorrect username or password.')
  }
  return { username, role: 'Administrator' }
}
