"use client"

import { X } from "lucide-react"

interface ImagePreviewProps {
  name: string
  url: string
  onDelete?: () => void
}

export default function ImagePreview({ name, url, onDelete }: ImagePreviewProps) {
  // flex-col 부모(FileBlock) 안에서 stretch 되면 이미지 옆에 긴 회색 여백이 남는다 → self-start
  return (
    <figure className={`group relative inline-block max-w-full self-start overflow-hidden rounded-md border border-border bg-surface-tertiary ${onDelete ? "max-sm:min-w-[54px]" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={name || "첨부 이미지"}
        className={`block max-h-80 w-auto max-w-full object-contain ${onDelete ? "max-sm:min-h-[52px]" : ""}`}
      />
      {name && (
        <figcaption className="border-t border-border bg-surface px-3 py-2 text-caption text-text-tertiary max-sm:wrap-anywhere">
          {name}
        </figcaption>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label="첨부 삭제"
          className="absolute right-2 top-2 flex size-11 shrink-0 sm:size-8 items-center justify-center rounded-full bg-black/60 text-white transition-opacity sm:[@media(hover:hover)]:opacity-0 sm:[@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100"
        >
          <X size={14} />
        </button>
      )}
    </figure>
  )
}
