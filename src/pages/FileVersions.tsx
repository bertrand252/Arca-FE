import { useEffect, useRef, useState } from 'react'
import { LoadingStatus } from '../components/LoadingStatus'
import { downloadFile, versionDownloadUrl } from '../api'
import { Icon } from '../components/icons'
import { Menu } from '../components/Menu'
import { currentVersion, parseSize, versionLabel, type FileEntry, type Version } from '../mocks/files'
import { DownloadDialog, iconFor, RestoreDialog } from './FilesDialogs'

// FILES / VERSIONS, a sub-page of Files opened from "View Versions" (Seann,
// Main Page 328:3; row menu 331:249, 330:51, 331:444; preview 331:645).
// Spec: docs/files-spec.md, "Versions".

// Rows 81 high, padding 30 / 20 / 30 / 40, gap 93. The header (65 high,
// padding 22 / 16 / 22 / 40) uses the same columns so they line up.
// Below 1024: VER, DATE & TIME, actions only (TYPE and SIZE are in the card).
const columns =
  'grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-x-[16px] pl-[28px] lg:grid-cols-[50px_150px_60px_65px_35px] lg:gap-x-[93px] lg:pl-[40px]'
const wideOnly = 'hidden lg:flex'

type DialogState = { kind: 'restore' | 'download'; version: Version }

export function VersionsView({ file }: { file: FileEntry }) {
  const [menu, setMenu] = useState<{ version: Version; top: number } | null>(null)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [preview, setPreview] = useState<Version | null>(null)
  // The "⋮" button of the open menu; focus returns there after its dialog.
  const opener = useRef<HTMLElement | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const current = currentVersion(file)
  const rows = [...file.versions].reverse() // newest first

  function act(kind: 'view' | 'restore' | 'download', version: Version) {
    setMenu(null)
    if (kind === 'view') setPreview(version)
    else setDialog({ kind, version })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* File card: 110 high, padding 30 / 0, the two groups 223 apart and centered. */}
      <section className="flex flex-col items-start gap-[16px] border-b border-border px-[7.5px] py-[30px] md:flex-row md:items-end md:justify-between">
        <div className="flex min-w-0 items-center gap-[20px]">
          <FileIcon file={file} />
          <FileTitle file={file} size={current.size} />
        </div>
        <dl className="flex shrink-0 gap-[74px] border-l border-border pl-[20px]">
          <div className="flex flex-col">
            <dt className="text-fyp-secondary text-secondary">Total Versions</dt>
            <dd className="text-fyp-header text-primary">{file.versions.length}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-fyp-secondary text-secondary">Current Version</dt>
            <dd className="text-fyp-header text-symbol-1">{versionLabel(current.number)}</dd>
          </div>
        </dl>
      </section>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div role="table" aria-label={`Versions of ${file.name}`} className="flex min-h-0 flex-1 flex-col">
          <div role="row" className={`${columns} border-b border-border py-[22px] pr-[16px] text-fyp-secondary text-primary`}>
            <span role="columnheader" className="flex h-[20px] items-center">VER</span>
            <span role="columnheader" className="flex h-[20px] items-center">DATE &amp; TIME</span>
            <span role="columnheader" className={`${wideOnly} h-[20px] items-center`}>TYPE</span>
            <span role="columnheader" className={`${wideOnly} h-[20px] items-center`}>SIZE</span>
            {/* Figma starts ACTIONS 3 to the right of the row's 35-wide column. */}
            <span role="columnheader" className="flex h-[20px] items-center whitespace-nowrap">ACTIONS</span>
          </div>
          <div ref={list} role="rowgroup" onScroll={() => setMenu(null)} className="scrollbar-fyp min-h-0 flex-1 overflow-y-auto pr-[3px] [scrollbar-gutter:stable]">
            {rows.map((version) => {
              const isCurrent = version === current
              const open = menu?.version === version
              return (
                <div key={version.number} role="row" className={`${columns} relative border-b border-border py-[20px] pr-[12px] lg:py-[30px] lg:pr-[20px]`}>
                  {isCurrent && (
                    <span aria-hidden="true" className="absolute top-1/2 left-[12px] size-[7px] -translate-y-1/2 rounded-full bg-symbol-1 lg:left-[18px]" />
                  )}
                  <span role="cell" className={`flex h-[20px] items-center text-fyp-secondary text-primary ${isCurrent ? 'font-bold' : ''}`}>
                    {versionLabel(version.number)}
                  </span>
                  <span role="cell" className="flex h-[20px] items-center whitespace-pre text-fyp-secondary text-secondary">
                    {version.modified}
                  </span>
                  <span role="cell" className={`${wideOnly} h-[20px] items-center text-fyp-secondary text-secondary`}>
                    {file.type}
                  </span>
                  <span role="cell" className={`${wideOnly} h-[20px] items-center text-fyp-secondary text-secondary`}>
                    {version.size}
                  </span>
                  {/* The badge sits left of the 35-wide column, 31 before "⋮". */}
                  <span role="cell" className="flex h-[20px] items-center justify-end gap-[21.5px]">
                    {isCurrent && (
                      <span className="flex h-[16px] shrink-0 items-center rounded-[5px] bg-symbol-1 px-[10px] font-sans text-[11px] leading-[14px] font-normal text-badge-ink">
                        CURRENT
                      </span>
                    )}
                    {/* 22 × 22 FYP/Selected circle behind "⋮" while its menu is open (331:350). */}
                    <button
                      type="button"
                      aria-label={`Actions for version ${versionLabel(version.number)}`}
                      aria-haspopup="menu"
                      aria-expanded={open}
                      onClick={(e) => {
                        const row = e.currentTarget.closest<HTMLElement>('[role=row]')!
                        opener.current = e.currentTarget
                        // Level with the circle's top (29 below the row top, as
                        // drawn; less on phones); offsets ignore the page zoom.
                        setMenu({ version, top: row.offsetTop - list.current!.scrollTop + e.currentTarget.offsetTop })
                      }}
                      className={`hover-fill -my-px -mr-[9.5px] flex size-[22px] shrink-0 items-center justify-center rounded-full text-primary ${open ? 'bg-selected' : ''}`}
                    >
                      <Icon name="kebab" />
                    </button>
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Row menu (331:376): 196 wide, padding 12 / 16, 69 from the table's right edge. */}
        {menu && (
          <Menu
            onClose={() => setMenu(null)}
            returnFocus={opener.current}
            label={`Actions for version ${versionLabel(menu.version.number)}`}
            style={{ top: menu.top }}
            className="right-[53px] w-[196px] px-[16px] py-[12px] shadow-menu lg:right-[69px]"
          >
            <VersionMenuItem icon="eye" onClick={() => act('view', menu.version)}>
              View
            </VersionMenuItem>
            {/* The current version cannot be restored onto itself. The API has no
                rollback endpoint yet (docs/api.md, gap 3), so API files cannot restore. */}
            <VersionMenuItem
              icon="restore"
              disabled={menu.version === current || file.id !== undefined}
              onClick={() => act('restore', menu.version)}
            >
              Restore
            </VersionMenuItem>
            <VersionMenuItem icon="download" onClick={() => act('download', menu.version)}>
              Download
            </VersionMenuItem>
          </Menu>
        )}
      </div>

      {dialog?.kind === 'restore' && (
        <RestoreDialog file={file} version={dialog.version} onClose={() => setDialog(null)} returnFocus={opener.current} />
      )}
      {dialog?.kind === 'download' && (
        <DownloadDialog
          items={[{ ...file, size: dialog.version.size }]}
          onDownload={
            file.id !== undefined && dialog.version.id !== undefined
              ? () => downloadFile(versionDownloadUrl(file.id!, dialog.version.id!), parseSize(dialog.version.size))
              : undefined
          }
          onClose={() => setDialog(null)}
          returnFocus={opener.current}
        />
      )}
      {preview && <Preview file={file} version={preview} onClose={() => setPreview(null)} returnFocus={opener.current} />}
    </div>
  )
}

// Items 32 high, padding 0 / 5, gap 10, FYP/Selected on hover (331:377). The
// icons keep their own widths, so the labels do not line up, as in Figma.
function VersionMenuItem({
  icon,
  disabled,
  onClick,
  children,
}: {
  icon: 'eye' | 'restore' | 'download'
  disabled?: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className="flex h-[32px] items-center gap-[10px] px-[5px] text-left text-fyp-secondary text-primary outline-none hover:bg-selected focus-visible:bg-selected disabled:opacity-45 disabled:hover:bg-transparent"
    >
      <Icon name={icon} className="shrink-0" />
      {children}
    </button>
  )
}

// 33 × 41.8 file icon in FYP/Symbol_1 (the row icons at 2.2×).
function FileIcon({ file, preview = false }: { file: FileEntry; preview?: boolean }) {
  return <Icon name={iconFor(file)} className={`h-[41.8px] w-[33px] shrink-0 ${preview ? 'text-preview-accent' : 'text-symbol-1'}`} />
}

// Name in 24 / 600 (FYP/Header without upper case), then "<TYPE> File • <size>".
// Figma's "•" is a 21-wide list bullet between the two texts.
function FileTitle({ file, size }: { file: FileEntry; size: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <h2 className="truncate text-fyp-header normal-case">{file.name}</h2>
      <p className="flex text-fyp-secondary">
        {file.type} File
        <span aria-hidden="true" className="w-[21px] text-center">
          •
        </span>
        <span className="sr-only">, </span>
        {size}
      </p>
    </div>
  )
}

// Full-screen preview (331:645): FYP/Primary at 85% over the whole page, the
// close "×" and the file at 23,23 in FYP/Background, the image centered.
// Only images uploaded in this session have content to show (no API yet);
// everything else gets a message (Bertrand, 2026-10-29: "try it first").
function Preview({
  file,
  version,
  onClose,
  returnFocus,
}: {
  file: FileEntry
  version: Version
  onClose: () => void
  returnFocus?: HTMLElement | null
}) {
  const close = useRef<HTMLButtonElement>(null)
  const [imageState, setImageState] = useState<'loading' | 'ready' | 'error'>('loading')
  useEffect(() => {
    close.current?.focus()
    return () => returnFocus?.focus()
  }, []) // only on open and close

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview of ${file.name}, version ${versionLabel(version.number)}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
        if (e.key === 'Tab') e.preventDefault() // the close button is the only control
      }}
      className="fixed inset-0 z-50 bg-scrim/85"
    >
      <div className="absolute top-[23px] right-[23px] left-[23px] flex items-center gap-[24px] text-preview-ink lg:right-auto lg:gap-[41px]">
        <button ref={close} type="button" aria-label="Close preview" onClick={onClose} className="hover-dim flex shrink-0">
          <Icon name="close" />
        </button>
        <div className="flex min-w-0 items-center gap-[20px]">
          <FileIcon file={file} preview />
          <FileTitle file={file} size={version.size} />
        </div>
      </div>
      <div className="flex h-full items-center justify-center px-[16px] pt-[96px] pb-[16px] lg:p-[100px]">
        {version.url && imageState !== 'error' ? (
          <>
            {imageState === 'loading' && <LoadingStatus className="text-preview-ink">Loading preview…</LoadingStatus>}
            <img
              src={version.url}
              alt={file.name}
              onLoad={() => setImageState('ready')}
              onError={() => setImageState('error')}
              className={imageState === 'ready' ? 'max-h-full max-w-full object-contain' : 'hidden'}
            />
          </>
        ) : (
          <div className="flex flex-col items-center gap-[20px] text-preview-ink">
            <Icon name={iconFor(file)} className="h-[83.6px] w-[66px] text-preview-accent" />
            <p className="text-fyp-body">Preview is not available for this file.</p>
          </div>
        )}
      </div>
    </div>
  )
}
