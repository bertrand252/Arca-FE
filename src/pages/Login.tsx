import { useState, type FormEvent } from 'react'
import { ArcaLogo } from '../components/ArcaLogo'
import { Icon } from '../components/icons'
import { ApiError, login, type User } from '../api'

// Figma: "Login Page" 227:188 (normal) and 235:409 (wrong password), page
// "Main Page", section "Website". Values are in docs/login-spec.md.
const fieldClass =
  'h-12 w-full rounded-[5px] border border-secondary bg-transparent px-5 text-base text-primary placeholder:text-secondary outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring sm:h-14 sm:px-6 sm:text-lg'

export function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)
    setLoading(true)
    try {
      onLogin(await login(username, password))
    } catch (err) {
      // Wrong credentials (401, or the mock's error) keep the Figma text; 429
      // (5 failed tries) says how long to wait (Retry-After, seconds); other
      // failures show the backend's message.
      setError(
        err instanceof ApiError && err.status === 429
          ? tooManyAttempts(err.retryAfter)
          : err instanceof ApiError && err.status !== 401
          ? err.message
          : err instanceof TypeError
            ? 'Cannot reach the server.'
            : 'The credentials you entered is incorrect',
      )
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-viewport flex-col justify-between gap-[32px] px-[16px] py-[24px] sm:px-[50px] sm:py-[35px]">
      <header className="h-[24px] border-b border-border">
        <p className="text-fyp-metadata text-primary">01 / AUTHENTICATION</p>
      </header>

      <div className="flex flex-col items-center gap-6 sm:gap-7">
        <h1 className="flex flex-col items-center">
          <ArcaLogo className="aspect-[245/65] w-60 text-primary sm:w-80" />
          <span className="font-mono text-[17px] leading-normal font-normal text-login-ink uppercase sm:text-[23px]">
            Private Digital Archive
          </span>
        </h1>

        <form
          onSubmit={handleSubmit}
          aria-busy={loading}
          className={`flex w-full max-w-[600px] flex-col border border-primary px-5 py-7 sm:px-10 sm:py-9 ${error ? 'gap-5' : 'gap-7'}`}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="username" className="text-base text-login-ink sm:text-lg">
                USERNAME
              </label>
              <input
                id="username"
                className={fieldClass}
                placeholder="Enter username"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-base text-login-ink sm:text-lg">
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`${fieldClass} pr-16 sm:pr-16`}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                  aria-invalid={!!error}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-sm text-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-focus-ring"
                >
                  <EyeIcon off={!showPassword} />
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-base text-symbol-1">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="hover-dim flex h-12 w-full items-center justify-center gap-[14px] rounded-[5px] bg-symbol-1 text-base text-background disabled:cursor-wait disabled:opacity-60 sm:h-14 sm:text-lg"
          >
            {loading ? 'SIGNING IN…' : 'SIGN IN'}
            {loading ? (
              <span
                aria-hidden="true"
                className="size-4 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
              />
            ) : (
              <svg viewBox="0 0 17 7.6155" className="h-[7.62px] w-[17px]" fill="currentColor" aria-hidden="true">
                <path d="M13.1923 7.6155L12.4788 6.90775L15.0788 4.30775H0V3.30775H15.0788L12.4845 0.70775L13.198 0L17 3.80775L13.1923 7.6155Z" />
              </svg>
            )}
          </button>
        </form>
        <p role="status" className="min-h-6 text-center text-base text-secondary">
          {loading ? 'Checking your credentials…' : ''}
        </p>
      </div>

      <footer className="flex items-center justify-between">
        <p className="text-fyp-secondary text-secondary">ARCA / SECURE ACCESS</p>
        <p className="flex items-center gap-[13px] text-fyp-secondary text-secondary">
          <span className="size-[7px] rounded-full bg-status-online" />
          SYSTEM ONLINE
        </p>
      </footer>
    </main>
  )
}

// 240 → "Too many attempts. Try again in 4 minutes."
function tooManyAttempts(seconds: number | null) {
  if (!seconds) return 'Too many attempts. Try again later.'
  if (seconds < 60) return `Too many attempts. Try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`
  const minutes = Math.ceil(seconds / 60)
  return `Too many attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`
}

// "off" is the Figma eye icon (227:227, also 334:1276 in Seann's library).
// "on" is Seann's open eye (334:1333, 17.69 × 11.84) centered in the same
// 18 × 16 box, so the field does not shift when it toggles (2026-10-29).
function EyeIcon({ off }: { off: boolean }) {
  return (
    <span className="flex h-[16px] w-[18px] items-center justify-center">
      <Icon name={off ? 'eyeOff' : 'eye'} />
    </span>
  )
}
