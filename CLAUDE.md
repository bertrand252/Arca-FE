@docs/backend-AGENTS.md

# Arca Frontend (arca-fe)

This repo holds the Arca frontend and serves as its Figma design workspace.
docs/backend-AGENTS.md is a copy of the backend team's document. Use it ONLY as
product context: features, terminology, data, and rules that must be reflected in
the UI. The sections about the server, SSH, Linux permissions, disks, and the
arca-be repo do NOT apply here.

## Language

- Chat with the user in Indonesian.
- Everything in the repo is in English: code, comments, UI text, docs, commit
  messages, PR descriptions.

## Scope

- This repo is frontend only. Do not touch the Arca server, SSH, Tailscale,
  or the arca-be repo.
- Do not create or change backend code.
- Do not store secrets, tokens, or credentials in the repo.

## Git

- Two main branches: develop (daily work) and main (stable version).
- Never commit directly to main. main is only updated through a Pull Request
  from develop, once a screen or feature is finished and working.
- All work is committed to develop. Before changing code, check that the active
  branch is develop and check git status.
- Small commits with clear messages, format: feat(screen-name): description.
- For large experiments that may not be kept, suggest a temporary branch off
  develop.
- Never run git reset --hard, git clean -fd, or git push --force without
  explicit approval.

## Stack

React + TypeScript + Tailwind CSS, built with Vite (team decision, Team Task
Assignment in Notion). Backend: Django + MySQL.

- Design tokens (colors and fonts from the FYP styles) live in one place: the
  @theme block in src/index.css. Components use token classes (bg-primary, etc.),
  never raw hex values.
- Do not add new dependencies without a clear reason.

## API

There is no API contract from the backend team yet. When one exists, store it in
docs/api.md. Until then, use dummy data kept in one place (src/mocks/) so it is
easy to swap for the real API.

## Figma design

- File: "Arca NAS" — [PASTE FIGMA LINK HERE]
- Lead designer: [TEAMMATE NAME]. Additional screens are made on each person's
  own WIP page, e.g. "Bertrand - WIP".
- Figma is accessed through Figma Console MCP (southleft/figma-console-mcp),
  because the free Figma plan only gets 6 tool calls per month on the official
  Figma MCP. The Desktop Bridge plugin must be running in Figma Desktop on the
  open file.
- Current file contents: References, Font Guideline, Login Page, Website (main
  frame), and Website (Cancelled). Ignore "Website (Cancelled)".
- Many elements are still Groups, not components yet.

### Design rules (mandatory)

1. Only create/change elements on the WIP page of the user who is working.
   Do not touch other pages.
2. Follow the style of the "Website" frame: layout, spacing, typography, colors.
3. Every content block uses the Card component. If it does not exist, ask first.
   Do not create it yourself.
4. Use the "FYP" text styles and color styles. Do not create new styles.
   Visible colors: #FFBC00, #C53D2F, #A9A9A4, #666666, #111111, #E5E1D8.
   Verify them against the FYP styles; do not assume.
5. Use auto layout.
6. Before drawing, explain the layout plan and wait for approval.
7. Finish one screen before moving to the next.
8. Match the lead designer's frames exactly, in Figma and in code: font family,
   font size, font weight, letter spacing, colors, spacing, sizes, icons, logo.
   Do not approximate or "improve". Read the values from the Figma file; for
   Space Grotesk the real weight is the style's wght axis value (see
   src/index.css), not the style name. If something has no example yet, ask.

When implementing in code, take colors and fonts from the FYP styles and turn them
into design tokens in one place. Do not hard-code hex values across files.

### Logo, favicon, and icons

- The Arca logo is the padlock "A" followed by "rca". In code it is
  `src/components/ArcaLogo.tsx`, an exact SVG export of the "Logo" node in the
  Figma Login Page (node 69:17, 245.1 × 65.34). It uses `currentColor`. Do not
  redraw or trace it.
- The browser tab icon is `public/favicon.svg`: only the padlock part of that
  same path (x 0–67.1). It is #111111 (FYP/Primary), and #E5E1D8
  (FYP/Background) on dark browser themes. It replaces the default Vite icon.
- Sidebar and top-bar icons are exact SVG exports from Seann's Main Page
  (frame 54:133) in `src/components/icons.tsx`, used as `<Icon name="home" />`.
- Any new logo or icon must be exported from Figma the same way, never drawn
  by hand or taken from an icon library, unless the designer has none and
  agrees.

## Required screens

1. Login (application account, not a Linux account). Spec: docs/login-spec.md
   (Figma frame 69:3; the uppercase-label version was deleted).
2. Dashboard: protection %, compression ratio, storage savings, primary vs
   backup storage capacity. Spec: docs/dashboard-spec.md (Figma page
   "Bertrand - WIP", frames 99:2 / 99:269 / 102:1502).
3. File browser: upload, download, rename, delete, folders. Recent and
   Favorites live here too. Seann owns the Files screen. Bertrand approved
   starting the code on 2026-10-15 from the frames on "Bertrand - WIP", before
   Seann's final approval; expect updates and re-check Figma before each part.
   Version history is a sub-page of Files, "FILES / VERSIONS", opened from
   "View Versions" in the file row menu (Versions merged into Files, Seann,
   2026-10-29; Main Page frames 328:3, 331:249, 330:51, 331:444, 331:645).
4. File detail: protected/unprotected, compression status, compression ratio,
   checksum verification status
5. Unprotected data list (mandatory, see backend-AGENTS.md section 16)
6. Recovery: per-file restore from redundant storage
7. ~~Admin: manage users and quotas~~ Dropped (team decision, 2026-10-08):
   every user gets the same quota, handled outside the app. Do not build a
   quota or user-management UI.

The sidebar has only two items, in one group with no separator line between
them: 01 Home (the Dashboard) and 02 Files (team decisions, 2026-10-07 and
2026-10-08; Versions merged into Files, Seann, 2026-10-29). There is no
Settings screen; the team are the
admins and reset things in the database directly.

Check the "Website" frame before proposing a new screen, to avoid duplicates.
Screen ideas that are not drawn yet live in docs/design-ideas.md.

## Building the Dashboard

The Dashboard is the next screen to build in code. Follow docs/dashboard-spec.md
exactly (sizes, gaps, styles, texts); it was read from the Figma frames on the
"Bertrand - WIP" page. Key points:

- Layout is the 1440 × 1024 desktop frame: sidebar 260 wide, top bar 83 high,
  content column 1110 wide (padding 25 / 35). No search box on the Dashboard.
  A footer 62 high sits at the very bottom of the page and is not sticky:
  "ARCA / PRIVATE DIGITAL ARCHIVE" on the left, the system status on the
  right (Seann, 2026-10-15; this replaces the 2026-10-08 decision to put the
  status in the sidebar).
- From 1024 wide up, Dashboard and Files fill exactly one window with no page
  scrolling (Bertrand, 2026-10-15): Shell's `fit` prop. On windows shorter
  than 1024 or narrower than 1440 the whole UI is scaled with CSS `zoom` =
  min(height / 1024, width / 1440) (src/main.tsx sets `--ui-zoom`). Use
  `h-viewport` / `min-h-viewport` instead of `h-screen` / `min-h-screen`.
- Below 1024 wide (phones, portrait tablets) there are no Figma frames;
  Bertrand approved our layout on 2026-10-29: no zoom, the page scrolls, the
  sidebar opens as a drawer from a burger in the top bar (the burger icon is
  not from Figma yet), the top bar sticks to the top (burger, logo, upload, user;
  search on its own row), the Details panel covers the screen, Dashboard
  columns stack, and the Files list shows size and date under the name below
  768. Breakpoints: `md` 768, `lg` 1024. Change it only with approval, or
  when the designers draw mobile frames. Details in docs/files-spec.md.
- The shell (Sidebar, TopBar, account menu) lives in src/components/Shell.tsx,
  because Files reuses it. The page is src/pages/Dashboard.tsx.
- Sidebar: 01 HOME (active on the Dashboard), 02 FILES, one group.
  Active item: FYP/Selected background with a 6px FYP/Primary bar on the left.
- Content blocks top to bottom: Title with greeting, warning banner (only when
  protection < 100%), Overview (Protection, Storage savings), Capacity (Primary
  and Backup storage bars), Details (Compression, System), Unprotected files.
- Put the dummy data in src/mocks/dashboard.ts with both states from the spec
  (State A: all protected; State B: backup storage full). The unprotected
  files and protected bytes are counted from the Files mock (src/mocks/files.ts)
  so both screens agree (Bertrand, 2026-10-29; State B is now about 86 GB, not
  the frame's 170 GB). Compute protection %, unprotected size, bar widths, and
  whether the banner shows from that data; do not hard-code them in the page.
- Greeting by local time: 05:00–11:59 "Good morning", 12:00–16:59 "Good
  afternoon", 17:00–04:59 "Good evening", then the user name and the status
  ("All files are protected." or "<size> needs attention.").
- Account menu: clicking the user name opens it; "Log out" returns to Login.
- Links "View unprotected data →" and "View all in Files →" go to Files
  filtered to Unprotected. Files is not built yet (Seann's screen), so keep
  them as links without a working target for now.
- Text uses the `text-fyp-*` utilities and token colors only. The shell has a
  few raw values copied exactly from Seann's Main Page (sidebar tagline IBM
  Plex Mono Regular 11px FYP/Primary, footer text Space Grotesk 12px weight
  400, nav labels #000000, status dot #4E9B66). Add these as named tokens in
  src/index.css, like the Login tokens, not as hex values in components.
- Icons: `<Icon name="home|files|search|upload|caret|logout" />`, from Seann's
  icon library (Main Page frame "SVG", 335:1344). The top bar has the upload
  icon again (Seann's frames, 2026-10-29), no bell. Files follows Seann's
  Main Page frames since 2026-10-29 (docs/files-spec.md, "Phase 3"); the
  sidebar logo is `ArcaSidebarLogo` (152 × 37), its own Figma export, not
  `ArcaLogo` scaled.
- Figma strokes in the Dashboard frames are "included in layout", so they add
  size like CSS borders. The FYP text utilities set Figma's line heights
  (Body 20, Secondary 18, Title 41, System_Data 21) because Chrome's
  `normal` rounds differently.

## UI label rules

- Use: Protected, Unprotected, Backup copy, Backup storage, Storage savings,
  Compression ratio.
- The UI says "Backup" where the backend docs say "redundant" (team decision,
  2026-10-07). Never show "Redundant" in the UI.
- Never write "RAID" or "Mirror" in the UI.
- Protection % is calculated from original file size, not compressed size.
  Show both separately.
- Never show a file as Protected unless it has been verified.

## Decisions that shape the UI

- Deleting a file does NOT delete its backup copy (Bertrand, 2026-10-08:
  "otherwise what is the backup for"). The Delete pop-up says the backup copy
  is kept, and the Recovery screen can restore deleted files. Confirm with the
  backend team that the API keeps backup copies on delete.
- A deleted file can be restored only ONCE (Bertrand, 2026-10-08). Every place
  that offers a restore (Delete pop-up, Recovery screen, Restore pop-up) must
  say this clearly and prominently: "You can restore this file only once."
  Confirm the exact rule with the backend team.
