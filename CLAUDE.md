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

When implementing in code, take colors and fonts from the FYP styles and turn them
into design tokens in one place. Do not hard-code hex values across files.

## Required screens

1. Login (application account, not a Linux account)
2. Dashboard: protection %, compression ratio, storage savings, primary vs
   redundant storage capacity
3. File browser: upload, download, rename, delete, folders
4. File detail: protected/unprotected, compression status, compression ratio,
   checksum verification status
5. Unprotected data list (mandatory, see backend-AGENTS.md section 16)
6. Recovery: per-file restore from redundant storage
7. Admin: manage users and quotas

Check the "Website" frame before proposing a new screen, to avoid duplicates.
Screen ideas that are not drawn yet live in docs/design-ideas.md.

## UI label rules

- Use: Protected, Unprotected, Redundant copy, Storage savings, Compression ratio.
- Never write "RAID" or "Mirror" in the UI.
- Protection % is calculated from original file size, not compressed size.
  Show both separately.
- Never show a file as Protected unless it has been verified.

## Open questions

Does deleting a file also delete its redundant copy? This decides whether the
Recovery screen shows "deleted files" or "files damaged/missing on primary".
Do not assume. Ask before designing or building the Recovery screen.
