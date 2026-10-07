# Login Page spec

Source of truth: Figma file "Arca NAS", Page 1, section "Website", frame
**"Login Page" (node 69:3)**. Read on 2026-10-07.

- The other cream version (node 54:108, uppercase "USERNAME" labels) was deleted
  by the designer. Do not use it.
- Ignore the Login Page inside "Website (Cancelled)".
- Code: `src/pages/Login.tsx`, logo `src/components/ArcaLogo.tsx`, tokens
  `src/index.css`.

Node IDs change when frames are moved or recreated. If 69:3 is missing, find
the "Login Page" frame inside the "Website" section and re-check these values.

## Fonts

Space Grotesk is a variable font in Figma. Its real weight is the text style's
`wght` axis value, not the style name.

| Element | FYP style | Font | Size | Weight | Color |
|---|---|---|---|---|---|
| "Username", "Password" labels | FYP/File_name | Space Grotesk | 16px | 500 | FYP/Primary #111111 |
| Input text | FYP/Body | Space Grotesk | 16px | 400 | FYP/Background #E5E1D8 |

Line height is "auto" in Figma, which is `normal` in CSS. Labels are mixed case
and left-aligned with the inputs.

## Layout

The page is 1440×1024 with a #E5E1D8 background, and the card sits in the
center. There is no auto layout in Figma, so the gaps below are measured from
node positions.

| Element | Size | Style |
|---|---|---|
| Card | 582.5 × 397 | Fill FYP/Background, 5px outline #000000 (inside), radius 15 |
| Logo (node 69:17) | 245.1 × 65.3 | #111111, centered |
| Input (×2) | 300.9 × 40.9 | Fill #000000, 1px border FYP/Border #A9A9A4 (inside), radius 3, text inset 10px |
| Eye icon (password) | 20 × 20 | FYP/Border, 18px from the input's right edge, vertically centered |
| Login button | 139.8 × 32.1 | Fill #D85A32, radius 3, white ▶ icon 20.5px, no text |

Vertical gaps, top to bottom:

| From → to | Gap |
|---|---|
| Card top → logo | 53 |
| Logo → "Username" label | 40 |
| Label → input | 1 |
| Username input → "Password" label | 16 |
| Password input → button | 24 |
| Button → card bottom | 41 |

## Colors that are not FYP styles

| Where | Value | Closest FYP style |
|---|---|---|
| Login button | #D85A32 | Symbol_1 #C53D2F |
| Input fill and card outline | #000000 | Primary #111111 |
| Page background | #E5E1D8 (raw) | Same value as FYP/Background |

The code keeps the exact Figma values as tokens `--color-login-button` and
`--color-login-ink` in `src/index.css`. We asked the designer whether these
should become FYP styles.

## Not in the design yet

- There is no error, focus, loading, or disabled state. The code shows an error
  line under the inputs (FYP/Secondary, Symbol_1), a Symbol_2 focus outline, and
  a dimmed button while logging in. Replace these once the designer draws them.
- The login button is icon-only. The code adds `aria-label="Log in"`.
