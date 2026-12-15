"use client"

import { X } from "lucide-react"

interface VideoPreviewProps {
  name: string
  url: string
  mimeType: string
  onDelete?: () => void
}

export default function VideoPreview({ name, url, mimeType, onDelete }: VideoPreviewProps) {
  return (
    <div className="group relative overflow-hidden rounded-md border border-border bg-black">
      <video
        controls
        preload="metadata"
        className={`block max-h-96 w-full ${onDelete ? "max-sm:min-h-24" : ""}`}
      >
        <source src={url} type={mimeType} />
        {name}
      </video>
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label="첨부 삭제"
          className="flex size-11 items-center justify-center rounded-full bg-black/60 text-white transition-opacity max-sm:my-2 max-sm:ml-auto max-sm:mr-2 sm:absolute sm:right-2 sm:top-2 sm:size-8 sm:[@media(hover:hover)]:opacity-0 sm:[@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}
