# Login Page spec

Source of truth: Figma file "Arca NAS", page "Main Page", section "Website"
(54:64). Read on 2026-10-15.

- **"Login Page" 227:188**: normal state.
- **"Login Page" 235:409**: wrong-password state.
- The old frame 69:3 no longer exists. Ignore the Login Page inside
  "Website (Cancelled)".
- Code: `src/pages/Login.tsx`, logo `src/components/ArcaLogo.tsx`, tokens
  `src/index.css`.

Node IDs change when frames are moved or recreated. If these are missing, find
the "Login Page" frames inside the "Website" section and re-check these values.

## Fonts

Space Grotesk is a variable font in Figma. Its real weight is the text style's
`wght` axis value, not the style name (all Space Grotesk text here is style
"Bold" with wght 400). Line height is "auto" everywhere (`normal` in CSS) and
letter spacing is 0. All uppercase text is typed in uppercase in Figma (text
case "Original"), except the tagline, which uses text case "Upper".

| Element | FYP style | Font | Size | Weight | Color |
|---|---|---|---|---|---|
| "01 / AUTHENTICATION" | FYP/Metadata | IBM Plex Mono Medium | 14px | 500 | FYP/Primary #111111 |
| "PRIVATE DIGITAL ARCHIVE" tagline | none | IBM Plex Mono Regular | 18px | 400 | #000000 (raw) |
| "USERNAME", "PASSWORD" labels | FYP/Body | Space Grotesk | 16px | 400 | #000000 (raw) |
| Placeholders "Enter username", "Enter password" | FYP/Secondary | Space Grotesk | 14px | 400 | FYP/Secondary #666666 |
| "SIGN IN" | FYP/Secondary | Space Grotesk | 14px | 400 | FYP/Background #E5E1D8 |
| Error line | FYP/Secondary | Space Grotesk | 14px | 400 | FYP/Symbol_1 #C53D2F |
| "ARCA / SECURE ACCESS", "SYSTEM ONLINE" | FYP/Secondary | Space Grotesk | 14px | 400 | FYP/Secondary #666666 |

## Layout

The frame is 1440 × 1024, fill FYP/Background. It is one vertical auto layout:
padding 35 top/bottom, 50 left/right, children centered. The three children
are Header, Body, and Footer; the gap between them (269.5 normal, 263.5 error)
is what is left of the height, so in code it is `justify-between`.

| Element | Size | Style |
|---|---|---|
| Header | 1340 × 24 | Bottom border 1px FYP/Border #A9A9A4 (inside), padding bottom 5, text at the top left |
| Body | 493 wide, hug | Vertical auto layout, gap 20, centered |
| Logo block | 249 × 88 | Vertical, gap 0: logo, then tagline |
| Logo (227:176) | 245 × 65 | FYP/Primary, centered |
| Tagline | 249 × 23 | Directly under the logo |
| Card | 493 wide, hug (265 normal, 277 error) | No fill, 1px FYP/Primary border (inside), square corners, padding 32 top/bottom and 35 left/right |
| Input (×2) | 421 × 40 | No fill, 1px FYP/Secondary border (inside), radius 5, padding 10 / 15 |
| Eye icon (password, 227:227) | 18 × 16 | FYP/Secondary, vertically centered. Padding says 15, but the input hugs to 421 so the icon sits at x 387, 16 from the right edge |
| Button | 421 × 34 | Fill FYP/Symbol_1, radius 5, padding 8, content centered, gap 14 between "SIGN IN" and the arrow |
| Arrow (232:268) | 17 × 7.62 | #E5E1D8 (raw fill, same value as FYP/Background) |
| Footer | 1340 × 18 | Left text and right status, spread to both edges |
| Status dot | 7 × 7 circle | #4E9B66 (raw), gap 13 to "SYSTEM ONLINE" |

## Gaps

| Between | Gap |
|---|---|
| Logo block → card | 20 |
| Label → input | 5 |
| Username group → password group | 7 |
| Password group → error line (error state) | 7 |
| Credentials → button | 28 normal, 15 error |

## Colors that are not FYP styles

| Where | Value | Closest FYP style |
|---|---|---|
| Labels and tagline | #000000 | Primary #111111 |
| Status dot | #4E9B66 | none |
| Arrow icon | #E5E1D8 | Same value as FYP/Background |

The code keeps these as tokens in `src/index.css`: `--color-login-ink`
(labels and tagline) and `--color-status-online` (shared with the app shell
footer). The arrow uses the FYP/Background token, since the value is the same.

## States

- **Normal (227:188)**: as above.
- **Wrong password (235:409)**: a line "The credentials you entered is
  incorrect" appears under the password input (gap 7), and the gap between
  the credentials and the button drops from 28 to 15. Everything else is the
  same; the card grows by 12 and the page stays centered. The text is kept
  exactly as in Figma (Bertrand, 2026-10-15).

## Not in the design yet

- Only the "eye off" icon exists. It is Material Symbols `visibility_off`
  stretched to 18 × 16. When the password is visible, the code shows its pair
  `visibility` in the same box (Bertrand approved, 2026-10-15). Replace it if
  the designer draws one.
- There is no typed-text, focus, loading, or disabled state. The code uses
  typed text in FYP/Primary, native password dots, a Symbol_2 focus outline,
  and a dimmed button while logging in. Replace these once the designer draws
  them.
