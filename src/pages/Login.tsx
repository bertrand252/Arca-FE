import { useState, type FormEvent } from 'react'
import { ArcaLogo } from '../components/ArcaLogo'
import { login, type User } from '../mocks/auth'

// Figma: "Login Page" frame 69:3 inside the "Website" section.
// Sizes and gaps are read from that frame; the card's 5px outline sits inside
// its 582.5×397 box, so vertical paddings are the Figma gaps minus 5px.
const fieldClass =
  'h-[41px] w-full rounded-[3px] border border-border bg-login-ink px-[10px] text-fyp-body text-background outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-symbol-2'

// Password mask drawn as a repeating 6-spoke asterisk, sized from the Figma
// render (~7.5px glyph, 8.4px pitch, vertically centered). The browser's
// Space Grotesk "*" sits high and small, so the font glyph can't match.
const ASTERISK_PITCH = 8.4
const asteriskMask = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 100"><g stroke="#000" stroke-width="14"><path d="M38 12V88M5.1 31L70.9 69M5.1 69L70.9 31"/></g></svg>',
)}")`

export function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [passwordFocused, setPasswordFocused] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      onLogin(await login(username, password))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.')
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="flex w-[582.5px] max-w-full flex-col items-center rounded-[15px] border-[5px] border-login-ink pt-[48px] pb-[36px]"
      >
        <h1>
          <ArcaLogo className="h-[65.3px] w-[245.1px] text-primary" />
        </h1>

        <div className="mt-[40px] flex w-[301px] max-w-full flex-col">
          <label htmlFor="username" className="text-fyp-file-name">
            Username
          </label>
          <input
            id="username"
            className={`${fieldClass} mt-px`}
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />

          <label htmlFor="password" className="mt-4 text-fyp-file-name">
            Password
          </label>
          <div className="relative mt-px w-full">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              className={`${fieldClass} pr-10`}
              // Browsers always mask with dots; hide them and draw asterisks on top.
              style={showPassword ? undefined : { color: 'transparent', caretColor: 'transparent' }}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
            />
            {!showPassword && (
              // ponytail: caret is always drawn at the end; mid-string editing works but isn't shown.
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-[11px] right-10 flex items-center overflow-hidden whitespace-nowrap text-fyp-body text-background"
              >
                <span
                  className="h-[10px] shrink-0 bg-background"
                  style={{
                    width: password.length * ASTERISK_PITCH,
                    maskImage: asteriskMask,
                    maskSize: `${ASTERISK_PITCH}px 10px`,
                    maskRepeat: 'repeat-x',
                  }}
                />
                {passwordFocused && <span className="animate-pulse">|</span>}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-[18px] -translate-y-1/2 text-border"
            >
              <EyeIcon off={!showPassword} />
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-fyp-secondary text-symbol-1">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          aria-label="Log in"
          className="mt-[24px] flex h-[32px] w-[140px] items-center justify-center rounded-[3px] bg-login-button text-background disabled:cursor-wait disabled:opacity-60"
        >
          <svg viewBox="0 0 19 19" className="size-[20.5px]" fill="currentColor" aria-hidden="true">
            <path d="M4 2l13 7.5L4 17z" />
          </svg>
        </button>
      </form>
    </main>
  )
}

// Material Symbols "visibility" / "visibility_off" (Apache 2.0).
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
      {off ? (
        <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
      ) : (
        <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
      )}
    </svg>
  )
}
