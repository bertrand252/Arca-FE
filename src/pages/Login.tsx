import { useState, type FormEvent } from 'react'
import { ArcaLogo } from '../components/ArcaLogo'
import { login, type User } from '../mocks/auth'

// Figma: "Login Page" 227:188 (normal) and 235:409 (wrong password), page
// "Main Page", section "Website". Values are in docs/login-spec.md.
const fieldClass =
  'h-[40px] w-full rounded-[5px] border border-secondary bg-transparent px-[15px] text-fyp-secondary text-primary placeholder:text-secondary outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-symbol-2'

export function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(false)
    setLoading(true)
    try {
      onLogin(await login(username, password))
    } catch {
      setError(true)
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-viewport flex-col justify-between px-[50px] py-[35px]">
      <header className="h-[24px] border-b border-border">
        <p className="text-fyp-metadata text-primary">01 / AUTHENTICATION</p>
      </header>

      <div className="flex flex-col items-center gap-[20px]">
        <h1 className="flex flex-col items-center">
          <ArcaLogo className="h-[65px] w-[245px] text-primary" />
          <span className="font-mono text-[18px] leading-[normal] font-normal text-login-ink uppercase">
            Private Digital Archive
          </span>
        </h1>

        <form
          onSubmit={handleSubmit}
          className={`flex w-[493px] max-w-full flex-col border border-primary px-[35px] py-[32px] ${error ? 'gap-[15px]' : 'gap-[28px]'}`}
        >
          <div className="flex flex-col gap-[7px]">
            <div className="flex flex-col gap-[5px]">
              <label htmlFor="username" className="text-fyp-body leading-[20px] text-login-ink">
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

            <div className="flex flex-col gap-[5px]">
              <label htmlFor="password" className="text-fyp-body leading-[20px] text-login-ink">
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`${fieldClass} pr-[44px]`}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                  aria-invalid={error}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-[16px] -translate-y-1/2 text-secondary"
                >
                  <EyeIcon off={!showPassword} />
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-fyp-secondary text-symbol-1">
                The credentials you entered is incorrect
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-[34px] w-full items-center justify-center gap-[14px] rounded-[5px] bg-symbol-1 text-fyp-secondary text-background disabled:cursor-wait disabled:opacity-60"
          >
            SIGN IN
            {/* Figma export of the button's arrow vector (232:268). */}
            <svg viewBox="0 0 17 7.6155" className="h-[7.62px] w-[17px]" fill="currentColor" aria-hidden="true">
              <path d="M13.1923 7.6155L12.4788 6.90775L15.0788 4.30775H0V3.30775H15.0788L12.4845 0.70775L13.198 0L17 3.80775L13.1923 7.6155Z" />
            </svg>
          </button>
        </form>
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

// "off" is the Figma export of the eye icon (227:227): Material Symbols
// "visibility_off" stretched to 18Ã—16. Figma has no open eye, so "on" is its
// pair "visibility" in the same 18Ã—16 box (user approved, 2026-10-15).
function EyeIcon({ off }: { off: boolean }) {
  return off ? (
    <svg viewBox="0 0 18 16" className="h-[16px] w-[18px]" fill="currentColor" aria-hidden="true">
      <path d="M12.3545 8.48485L11.1682 7.31313C11.2909 6.68013 11.1068 6.08754 10.6159 5.53535C10.125 4.98316 9.49091 4.76768 8.71364 4.88889L7.52727 3.71717C7.75909 3.60943 7.99432 3.52862 8.23295 3.47475C8.47159 3.42088 8.72727 3.39394 9 3.39394C10.0227 3.39394 10.892 3.74747 11.608 4.45455C12.3239 5.16162 12.6818 6.0202 12.6818 7.0303C12.6818 7.29966 12.6545 7.55219 12.6 7.78788C12.5455 8.02357 12.4636 8.25589 12.3545 8.48485ZM14.9727 11.0303L13.7864 9.89899C14.3045 9.50842 14.7648 9.08081 15.167 8.61616C15.5693 8.15152 15.9136 7.6229 16.2 7.0303C15.5182 5.67003 14.5398 4.58923 13.2648 3.78788C11.9898 2.98653 10.5682 2.58586 9 2.58586C8.60454 2.58586 8.21591 2.61279 7.83409 2.66667C7.45227 2.72054 7.07727 2.80135 6.70909 2.90909L5.44091 1.65657C6 1.42761 6.57273 1.25589 7.15909 1.14141C7.74545 1.02694 8.35909 0.969697 9 0.969697C11.0591 0.969697 12.8932 1.53199 14.5023 2.65657C16.1114 3.78114 17.2773 5.23906 18 7.0303C17.6864 7.82492 17.2739 8.56229 16.7625 9.24242C16.2511 9.92256 15.6545 10.5185 14.9727 11.0303ZM15.3818 16L11.9455 12.6465C11.4682 12.7946 10.9875 12.9057 10.5034 12.9798C10.0193 13.0539 9.51818 13.0909 9 13.0909C6.94091 13.0909 5.10682 12.5286 3.49773 11.404C1.88864 10.2795 0.722727 8.82155 0 7.0303C0.286364 6.3165 0.647727 5.6532 1.08409 5.0404C1.52045 4.42761 2.01818 3.87879 2.57727 3.39394L0.327273 1.13131L1.47273 0L16.5273 14.8687L15.3818 16ZM3.72273 4.52525C3.32727 4.87542 2.96591 5.25926 2.63864 5.67677C2.31136 6.09428 2.03182 6.54545 1.8 7.0303C2.48182 8.39057 3.46023 9.47138 4.73523 10.2727C6.01023 11.0741 7.43182 11.4747 9 11.4747C9.27273 11.4747 9.53864 11.4579 9.79773 11.4242C10.0568 11.3906 10.3227 11.3535 10.5955 11.3131L9.85909 10.5455C9.70909 10.5859 9.56591 10.6162 9.42955 10.6364C9.29318 10.6566 9.15 10.6667 9 10.6667C7.97727 10.6667 7.10795 10.3131 6.39205 9.60606C5.67614 8.89899 5.31818 8.0404 5.31818 7.0303C5.31818 6.88215 5.32841 6.74074 5.34886 6.60606C5.36932 6.47138 5.4 6.32997 5.44091 6.18182L3.72273 4.52525Z" />
    </svg>
  ) : (
    <svg viewBox="40 -848 880 792" preserveAspectRatio="none" className="h-[16px] w-[18px]" fill="currentColor" aria-hidden="true">
      <path d="M480-320q75 0 127.5-52.5T660-500q0-75-52.5-127.5T480-680q-75 0-127.5 52.5T300-500q0 75 52.5 127.5T480-320Zm0-72q-45 0-76.5-31.5T372-500q0-45 31.5-76.5T480-608q45 0 76.5 31.5T588-500q0 45-31.5 76.5T480-392Zm0 192q-146 0-266-81.5T40-500q54-137 174-218.5T480-800q146 0 266 81.5T920-500q-54 137-174 218.5T480-200Zm0-300Zm0 220q113 0 207.5-59.5T832-500q-50-101-144.5-160.5T480-720q-113 0-207.5 59.5T128-500q50 101 144.5 160.5T480-280Z" />
    </svg>
  )
}
