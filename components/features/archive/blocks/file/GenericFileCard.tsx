"use client"

import type { ReactNode } from "react"
import { Download, File as FileIcon, X } from "lucide-react"

import { formatBytes } from "./formatBytes"

interface GenericFileCardProps {
  name: string
  /** 셀의 행·컬럼 맥락. 파일명과 동작 앞에 붙인다. */
  ariaLabel?: string
  size?: number
  url?: string
  icon?: ReactNode
  badge?: string
  onDelete?: () => void
  downloadLabel?: string
}

const SAFE_DOWNLOAD_SCHEMES = ["http:", "https:", "blob:", "data:"]

function getSafeDownloadHref(url?: string): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url, typeof window === "undefined" ? "http://localhost" : window.location.href)
    return SAFE_DOWNLOAD_SCHEMES.includes(parsed.protocol) ? parsed.toString() : null
  } catch {
    return null
  }
}

export default function GenericFileCard({
  name,
  ariaLabel,
  size,
  url,
  icon,
  badge,
  onDelete,
  downloadLabel = "다운로드",
}: GenericFileCardProps) {
  const actionName = (action: string) => [ariaLabel, name, action].filter(Boolean).join(" ")
  const sizeLabel = formatBytes(size)
  const safeHref = getSafeDownloadHref(url)

  return (
    <div className="group relative flex items-center gap-3 max-sm:flex-wrap rounded-md border border-border bg-surface px-4 py-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-tertiary text-text-secondary">
        {icon ?? <FileIcon size={18} />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 max-sm:min-w-16">
        <div className="flex items-center gap-2">
          <span className="truncate text-body text-text-primary">{name || "파일"}</span>
          {badge && (
            <span className="shrink-0 rounded-full bg-surface-tertiary px-2 py-0.5 text-caption text-text-secondary">
              {badge}
            </span>
          )}
        </div>
        {sizeLabel && <span className="text-caption text-text-tertiary">{sizeLabel}</span>}
      </div>
      {safeHref && (
        <a
          href={safeHref}
          target="_blank"
          rel="noreferrer noopener"
          download={name || undefined}
          // 첨부가 여러 개면 '다운로드'로만 읽혀 어느 파일인지 알 수 없다. 파일명은 옆의
          // 별개 텍스트라 동작과 연결되지 않으므로, 동작의 이름 자체에 넣는다.
          aria-label={ariaLabel || name ? actionName(downloadLabel) : undefined}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-sm px-3 text-body-sm text-text-secondary hover:bg-surface-tertiary"
        >
          <Download size={14} />
          <span>{downloadLabel}</span>
        </a>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={actionName("첨부 삭제")}
          className="flex size-11 shrink-0 sm:size-8 items-center justify-center rounded-sm text-text-tertiary hover:bg-surface-tertiary hover:text-text-primary"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}
